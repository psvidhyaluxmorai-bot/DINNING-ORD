"""Global search for the top-bar search box: menu dishes, today's orders and (managers / owners) staff.

Each result carries a `url` that the signed-in role can open, so the box never leads to a page the role cannot see.
"""
from django.contrib.auth import get_user_model
from django.db.models import Q
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import role_required

from .models import MenuItem, Order

User = get_user_model()

MIN_QUERY_LENGTH = 2
MAX_QUERY_LENGTH = 60
PER_GROUP = 5
ALL_ROLES = ("owner", "manager", "admin", "waiter", "kitchen", "cashier")
ORDER_ROLES = ("owner", "manager", "waiter", "kitchen", "cashier")
STAFF_ROLES = ("owner", "manager")

# Where each role lands when they pick a result. Roles without a matching page go to their home page.
PAGES = {
    "menu": {"owner": "/owner", "manager": "/manager/menu", "kitchen": "/kitchen/menu",   "waiter": "/waiter/new-order", "cashier": "/cashier", "admin": "/admin"},
    "order": {"owner": "/owner", "manager": "/manager", "waiter": "/waiter/orders", "kitchen": "/kitchen", "cashier": "/cashier"},
    "staff": {"owner": "/owner/staff", "manager": "/manager/staff"},
}


def order_number_to_pk(text):
    """'ORD-10012' or '10012' -> 12 (see Order.code)."""
    digits = "".join(ch for ch in text if ch.isdigit())
    if not digits:
        return None
    number = int(digits)
    return number - 10000 if number > 10000 else None


class GlobalSearchView(APIView):
    permission_classes = [role_required(*ALL_ROLES)]

    def get(self, request):
        query = (request.query_params.get("q") or "").strip()[:MAX_QUERY_LENGTH]
        if len(query) < MIN_QUERY_LENGTH:
            return Response({"results": []})

        role = request.user.role
        results = []

        for item in MenuItem._default_manager.filter(archived=False, name__icontains=query).order_by("name")[:PER_GROUP]:
            results.append({
                "id": f"menu-{item.pk}",
                "type": "Menu",
                "title": item.name,
                "detail": f"{item.category} · ₹{item.price:g}",
                "url": PAGES["menu"].get(role, f"/{role}"),
            })

        if role in ORDER_ROLES:
            order_filter = Q()
            if query.isdigit():
                order_filter |= Q(table=int(query))
            pk = order_number_to_pk(query)
            if pk:
                order_filter |= Q(pk=pk)
            if order_filter:
                # Latest orders first. No date filter: date lookups need MySQL timezone tables on some setups.
                orders = Order._default_manager.filter(order_filter).exclude(status="draft").order_by("-id")[:PER_GROUP]
                for order in orders:
                    where = f"Table {order.table}" if order.table else order.get_order_type_display()
                    results.append({
                        "id": f"order-{order.pk}",
                        "type": "Order",
                        "title": f"{order.code} · {where}",
                        "detail": order.status.replace("_", " ").title(),
                        "url": PAGES["order"].get(role, f"/{role}"),
                    })

        if role in STAFF_ROLES:
            people = (User.objects.filter(is_active=True)
                        .filter(Q(first_name__icontains=query) | Q(username__icontains=query))
                            .order_by("first_name", "username")[:PER_GROUP])
            for person in people:
                results.append({
                    "id": f"staff-{person.pk}",
                    "type": "Staff",
                    "title": person.first_name or person.username,
                    "detail": person.get_role_display(),
                    "url": PAGES["staff"].get(role, f"/{role}"),
                })

        return Response({"results": results})