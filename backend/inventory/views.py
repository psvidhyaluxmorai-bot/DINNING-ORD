# pylint: disable=no-member
"""Inventory: stock items, stock in / out / waste / count, suppliers, low-stock alerts."""
from decimal import Decimal, InvalidOperation

from django.db import IntegrityError, transaction

from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import role_required
from restaurant.services import notify
from restaurant.views import clean_text, ms

from .models import StockItem, StockMovement, Supplier

ADMINS = ("manager", "owner")
# Kitchen can see stock and log usage or waste.
READERS = ("manager", "owner", "kitchen")
MAX_QTY = Decimal("1000000")


def num(value, field, allow_zero=True):
    """Validate and normalize a decimal quantity."""
    try:
        decimal_value = Decimal(str(value)).quantize(Decimal("0.001"))
    except (InvalidOperation, ValueError) as exc:
        raise ValidationError({field: "Enter a valid number"}) from exc
    if (
        decimal_value < 0
        or decimal_value > MAX_QTY
        or (decimal_value == 0 and not allow_zero)
    ):
        message = "Number is out of range" if decimal_value else "Must be more than 0"
        raise ValidationError({field: message})
    return decimal_value


def item_json(item):
    """Serialize a stock item."""
    supplier_name = item.supplier.name if item.supplier else ""
    return {
        "id": item.id,
        "name": item.name,
        "category": item.category,
        "unit": item.unit,
        "quantity": float(item.quantity),
        "minimum": float(item.minimum),
        "cost": float(item.cost),
        "value": float(item.value),
        "low": item.low,
        "out": item.quantity <= 0,
        "supplierId": item.supplier_id,
        "supplier": supplier_name,
        "active": item.active,
    }


def move_json(movement):
    """Serialize a stock movement."""
    supplier_name = movement.supplier.name if movement.supplier else ""
    person = ""
    if movement.user:
        person = movement.user.first_name or movement.user.username
    return {
        "id": movement.id,
        "item": movement.item.name,
        "unit": movement.item.unit,
        "kind": movement.kind,
        "quantity": float(movement.quantity),
        "balance": float(movement.balance),
        "note": movement.note,
        "supplier": supplier_name,
        "by": person,
        "at": ms(movement.created_at),
    }


def supplier_json(supplier):
    """Serialize a supplier."""
    return {
        "id": supplier.id,
        "name": supplier.name,
        "phone": supplier.phone,
        "notes": supplier.notes,
        "active": supplier.active,
        "items": supplier.items.filter(active=True).count(),
    }


def supplier_of(value):
    """Resolve an active supplier identifier."""
    if value in (None, "", 0):
        return None
    try:
        return Supplier.objects.get(pk=int(value), active=True)
    except (Supplier.DoesNotExist, TypeError, ValueError) as exc:
        raise ValidationError(
            {"supplierId": "Supplier not found"}
        ) from exc


def alert_if_crossed(item, before):
    """Send one alert when stock reaches or passes the minimum."""
    crossed_minimum = (
        item.minimum > 0
        and before > item.minimum >= item.quantity
    )
    crossed_zero = item.quantity <= 0 < before
    if crossed_minimum or crossed_zero:
        if item.quantity <= 0:
            word = "is out of stock"
        else:
            remaining = item.quantity.normalize()
            word = f"is low ({remaining:f} {item.unit} left)"
        for role in ("manager", "owner", "kitchen"):
            notify("low_stock", f"{item.name} {word}", role=role)


class ItemsView(APIView):
    """List, create, and filter stock items."""

    permission_classes = [role_required(*READERS)]

    def get(self, request):
        """Return active items, or all items when inactive=1 is requested."""
        qs = StockItem.objects.select_related("supplier")
        if request.query_params.get("inactive") != "1":
            qs = qs.filter(active=True)
        return Response([item_json(i) for i in qs])

    @transaction.atomic
    def post(self, request):
        """Create a stock item."""
        if request.user.role not in ADMINS:
            raise ValidationError(
                {"detail": "Only a manager or owner can add stock items"}
            )
        data = request.data
        name = clean_text(data.get("name"), 80)
        if len(name) < 2:
            raise ValidationError({"name": "Name must be at least 2 characters"})
        if StockItem.objects.filter(name__iexact=name).exists():
            raise ValidationError({"name": "This stock item already exists"})
        unit = clean_text(data.get("unit") or "kg", 10)
        if not unit:
            raise ValidationError({"unit": "Unit is required"})
        qty = num(data.get("quantity", 0), "quantity")
        try:
            item = StockItem.objects.create(
                name=name,
                category=(
                    clean_text(data.get("category") or "General", 40)
                    or "General"
                ),
                unit=unit,
                quantity=qty,
                minimum=num(data.get("minimum", 0), "minimum"),
                cost=num(data.get("cost", 0), "cost"),
                supplier=supplier_of(data.get("supplierId")),
            )
        except IntegrityError as exc:
            raise ValidationError(
                {"name": "This stock item already exists"}
            ) from exc
        if qty > 0:
            StockMovement.objects.create(
                item=item,
                kind="in",
                quantity=qty,
                balance=qty,
                note="Opening stock",
                user=request.user,
            )
        return Response(item_json(item), status=201)


class ItemDetailView(APIView):
    """Update or deactivate a stock item."""

    permission_classes = [role_required(*ADMINS)]

    @transaction.atomic
    def patch(self, request, pk):
        """Apply updates to an existing stock item."""
        try:
            item = StockItem.objects.select_for_update().get(pk=pk)
        except StockItem.DoesNotExist as exc:
            raise ValidationError({"detail": "Item not found"}) from exc
        data = request.data
        if "name" in data:
            name = clean_text(data["name"], 80)
            if len(name) < 2:
                raise ValidationError(
                    {"name": "Name must be at least 2 characters"}
                )
            duplicate = (
                StockItem.objects.filter(name__iexact=name)
                .exclude(pk=pk)
                .exists()
            )
            if duplicate:
                raise ValidationError(
                    {"name": "This stock item already exists"}
                )
            item.name = name
        if "category" in data:
            item.category = clean_text(data["category"], 40) or "General"
        if "unit" in data:
            item.unit = clean_text(data["unit"], 10) or item.unit
        if "minimum" in data:
            item.minimum = num(data["minimum"], "minimum")
        if "cost" in data:
            item.cost = num(data["cost"], "cost")
        if "supplierId" in data:
            item.supplier = supplier_of(data["supplierId"])
        if "active" in data:
            item.active = bool(data["active"])
        item.save()
        return Response(item_json(item))


class MoveView(APIView):
    """Record received, used, wasted, or counted stock."""

    permission_classes = [role_required(*READERS)]

    @transaction.atomic
    def post(self, request, pk):
        """Apply a stock movement."""
        try:
            item = StockItem.objects.select_for_update().get(
                pk=pk,
                active=True,
            )
        except StockItem.DoesNotExist as exc:
            raise ValidationError({"detail": "Item not found"}) from exc
        kind = request.data.get("kind")
        if kind not in ("in", "out", "waste", "adjust"):
            raise ValidationError({"kind": "Choose in, out, waste or adjust"})
        if kind in ("in", "adjust") and request.user.role not in ADMINS:
            raise ValidationError(
                {
                    "detail": "Only a manager or owner can receive stock "
                    "or correct a count"
                }
            )
        allow_zero = kind == "adjust"
        qty = num(
            request.data.get("quantity"),
            "quantity",
            allow_zero=allow_zero,
        )
        note = clean_text(request.data.get("note"), 200)
        if kind in ("waste", "adjust") and len(note) < 3:
            raise ValidationError({"note": "Add a short reason"})
        before = item.quantity
        if kind == "in":
            delta = qty
        elif kind == "adjust":
            delta = qty - before
        else:
            delta = -qty
        if before + delta < 0:
            available = before.normalize()
            raise ValidationError(
                {"quantity": f"Only {available:f} {item.unit} in stock"}
            )
        supplier, cost = None, None
        if kind == "in":
            supplier = supplier_of(request.data.get("supplierId")) or item.supplier
            if request.data.get("cost") not in (None, ""):
                cost = num(request.data["cost"], "cost")
                item.cost = cost
        item.quantity = before + delta
        item.save()
        StockMovement.objects.create(
            item=item,
            kind=kind,
            quantity=delta,
            balance=item.quantity,
            note=note,
            supplier=supplier,
            cost=cost,
            user=request.user,
        )
        alert_if_crossed(item, before)
        return Response(item_json(item))


class MovementsView(APIView):
    """List stock movement history."""

    permission_classes = [role_required(*ADMINS)]

    def get(self, request):
        """Return recent movements, optionally filtered."""
        qs = StockMovement.objects.select_related("item", "user", "supplier")
        if request.query_params.get("item", "").isdigit():
            qs = qs.filter(item_id=int(request.query_params["item"]))
        movement_kind = request.query_params.get("kind")
        if movement_kind in ("in", "out", "waste", "adjust"):
            qs = qs.filter(kind=movement_kind)
        return Response([move_json(m) for m in qs[:200]])


class SuppliersView(APIView):
    """List and create suppliers."""

    permission_classes = [role_required(*ADMINS)]

    def get(self, _request):
        """Return active suppliers."""
        suppliers = Supplier.objects.filter(active=True)
        return Response([supplier_json(s) for s in suppliers])

    def post(self, request):
        """Create a supplier."""
        name = clean_text(request.data.get("name"), 80)
        if len(name) < 2:
            raise ValidationError(
                {"name": "Name must be at least 2 characters"}
            )
        if Supplier.objects.filter(name__iexact=name).exists():
            raise ValidationError({"name": "Supplier already exists"})
        supplier = Supplier.objects.create(
            name=name,
            phone=clean_text(request.data.get("phone"), 20),
            notes=clean_text(request.data.get("notes"), 200),
        )
        return Response(supplier_json(supplier), status=201)


class SupplierDetailView(APIView):
    """Deactivate a supplier."""

    permission_classes = [role_required(*ADMINS)]

    def delete(self, _request, pk):
        """Deactivate the selected supplier."""
        updated = Supplier.objects.filter(pk=pk).update(active=False)
        if not updated:
            raise ValidationError({"detail": "Supplier not found"})
        return Response(status=204)


class SummaryView(APIView):
    """Return inventory summary totals."""

    permission_classes = [role_required(*READERS)]

    def get(self, _request):
        """Return the inventory summary."""
        items = list(StockItem.objects.filter(active=True))
        low_count = sum(
            1 for item in items if item.low and item.quantity > 0
        )
        out_count = sum(1 for item in items if item.quantity <= 0)
        value = sum(
            (item.value for item in items),
            Decimal("0"),
        )
        return Response(
            {
                "items": len(items),
                "low": low_count,
                "out": out_count,
                "value": float(value),
            }
        )
