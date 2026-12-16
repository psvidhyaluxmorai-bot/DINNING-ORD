"""Regression tests for the QA bug report (Bugs_report_for_HMS.xlsx)."""
# Django models expose managers dynamically, which pylint cannot infer.
# pylint: disable=no-member
from datetime import date, datetime, timedelta
from accounts.models import User
from staffing.models import Attendance
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from restaurant.models import MenuItem, Order, Table
from restaurant.tests_features import Base
from staffing.models import Attendance

class PartySizeTests(Base):
    """Party size = table seats + 1 extra. T06 with 5 seats takes 6 people."""

    def book(self, party):
        Table.objects.filter(number=6).update(seats=5)
        return self.as_("waiter").post("/api/tables/6/status/", {
            "status": "reserved",
            "reservedFor": "",
            "partySize": party,
            "reservedAt": (timezone.localtime() + timedelta(days=1)).strftime("%Y-%m-%dT%H:%M"),
        }, format="json")

    def test_six_people_fit_table_with_five_seats(self):
        self.assertEqual(self.book(6).status_code, 200)

    def test_seven_people_do_not_fit_table_with_five_seats(self):
        response = self.book(7)
        self.assertEqual(response.status_code, 400, response.data)
        self.assertIn("partySize", response.data)

class BookingTests(Base):
    """BUG TC_001 (past time) and TC_002 (customer name is optional)."""

    def book(self, **extra):
        """Create a table reservation request with optional overrides."""
        body = {"status": "reserved", "reservedFor": "", "partySize": 2,
                "reservedAt": (timezone.localtime() + timedelta(days=1)).strftime("%Y-%m-%dT%H:%M")}
        body.update(extra)
        return self.as_("waiter").post("/api/tables/1/status/", body, format="json")

    def test_booking_without_customer_name_is_accepted(self):  # TC_002
        """Customer name should not be required for a reservation."""
        response = self.book(reservedFor="")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["status"], "reserved")

    def test_booking_with_past_time_is_rejected(self):  # TC_001
        """Reservations in the past should be rejected."""
        past = (timezone.localtime() - timedelta(days=1)).strftime("%Y-%m-%dT%H:%M")
        response = self.book(reservedAt=past)
        self.assertEqual(response.status_code, 400, response.data)
        self.assertIn("reservedAt", response.data)


class GlobalSearchTests(Base):
    """BUG TC_001: the top-bar search box had no backend endpoint."""

    def test_search_requires_a_signed_in_user(self):
        """Anonymous search requests should be unauthorized."""
        response = APIClient().get("/api/search/?q=ma")
        self.assertIn(response.status_code, (401, 403))

    def test_short_query_returns_nothing(self):
        """Search queries shorter than two characters should have no results."""
        response = self.as_("waiter").get("/api/search/?q=m")
        self.assertEqual(response.data["results"], [])

    def test_menu_results_are_returned_with_a_role_url(self):
        """Menu matches should include a waiter-facing role URL."""
        dish = MenuItem.objects.filter(archived=False).first()
        response = self.as_("waiter").get(f"/api/search/?q={dish.name[:4]}")
        types = {item["type"] for item in response.data["results"]}
        self.assertIn("Menu", types)
        menu_result = next(item for item in response.data["results"] if item["type"] == "Menu")
        self.assertTrue(menu_result["url"].startswith("/waiter"))

    def test_staff_results_are_only_for_managers_and_owners(self):
        """Staff matches should be hidden from waiter users."""
        waiter_view = self.as_("waiter").get("/api/search/?q=Manager")
        manager_view = self.as_("manager").get("/api/search/?q=Manager")
        self.assertNotIn("Staff", {r["type"] for r in waiter_view.data["results"]})
        self.assertIn("Staff", {r["type"] for r in manager_view.data["results"]})

    def test_order_can_be_found_by_table_number(self):
        """Orders should be searchable by their table number."""
        Order.objects.create(table=12, order_type="dine_in", status="new")
        response = self.as_("waiter").get("/api/search/?q=12")
        self.assertIn("Order", {r["type"] for r in response.data["results"]})


class ActionCentreTests(Base):
    """BUG BUG_003: low-stock dishes were missing from Needs Attention."""

    def test_low_stock_dish_is_counted_and_listed(self):
        """Low-stock dishes should appear in dashboard alerts."""
        dish = MenuItem.objects.filter(archived=False).first()
        dish.stock_count = 2
        dish.low_stock_threshold = 5
        dish.save()
        data = self.as_("owner").get("/api/reports/dashboard/").data
        self.assertGreaterEqual(data["alerts"]["lowStockCount"], 1)
        self.assertIn(dish.name, [item["name"] for item in data["alerts"]["lowStock"]])


class MonthlyAttendanceTests(Base):
    """BUG TC_003: an open check-in today must count as Present straight away."""

    def test_open_checkin_today_counts_as_present(self):
        """An open check-in today should count toward Present immediately."""
        cashier = User.objects.get(username="cashier")
        Attendance.objects.create(user=cashier, date=timezone.localdate(), clock_in=timezone.now())
        month = timezone.localdate().strftime("%Y-%m")
        data = self.as_("cashier").get(f"/api/staff/attendance/summary/?month={month}").data
        self.assertEqual(data["counts"]["P"], 1)

class NightShiftAttendanceTests(Base):
    """Rule: 9 worked hours = Present, less = Half Day. A night shift counts on the date it started."""

    def setUp(self):
        super().setUp()
        self.cashier = User.objects.get(username="cashier")
        # Joined before the test dates, so those days are not treated as "before joining".
        User.objects.filter(pk=self.cashier.pk).update(date_joined=timezone.make_aware(datetime(2026, 11, 1, 9, 0)))

    def punch(self, day, start, end):
        Attendance.objects.create(
            user=self.cashier,
            date=day,
            clock_in=timezone.make_aware(start),
            clock_out=timezone.make_aware(end),
        )

    def status_of(self, day):
        data = self.as_("cashier").get("/api/staff/attendance/summary/?month=2026-12").data
        return next(row["status"] for row in data["days"] if row["date"] == day)

    def test_night_shift_9pm_to_6am_is_present_on_start_date(self):
        self.punch(date(2026, 12, 9), datetime(2026, 12, 9, 21, 0), datetime(2026, 12, 10, 6, 0))
        self.assertEqual(self.status_of("2026-12-09"), "P")

    def test_under_nine_hours_is_half_day(self):
        self.punch(date(2026, 12, 11), datetime(2026, 12, 11, 9, 0), datetime(2026, 12, 11, 15, 0))
        self.assertEqual(self.status_of("2026-12-11"), "HD")