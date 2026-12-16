"""Regression tests for the second QA bug list (09-12-2026)."""

# pylint: disable=no-member

from datetime import timedelta

from django.utils import timezone

from restaurant.models import Notification
from restaurant.tests_features import Base


class RoundTwoTests(Base):
    """Regression tests for the second QA bug list."""

    def test_duplicate_stock_name_is_refused_ignoring_case(self):
        """Stock names should be unique regardless of case."""
        body = {
            "name": "Test Prawn",
            "unit": "kg",
            "quantity": 0,
            "minimum": 0,
            "cost": 0,
        }
        first = self.as_("manager").post(
            "/api/inventory/items/",
            body,
            format="json",
        )
        self.assertEqual(first.status_code, 201, first.data)
        second = self.as_("manager").post(
            "/api/inventory/items/",
            {**body, "name": "test prawn"},
            format="json",
        )
        self.assertEqual(second.status_code, 400, second.data)

    def test_leave_request_notifies_manager_and_owner(self):
        """Leave requests should notify managers and owners."""
        start = timezone.localdate() + timedelta(days=10)
        end = start + timedelta(days=1)
        response = self.as_("cashier").post(
            "/api/staff/leave-requests/",
            {
                "startDate": start.isoformat(),
                "endDate": end.isoformat(),
                "reason": "Family function",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertTrue(
            Notification.objects.filter(
                kind="leave",
                role="manager",
            ).exists()
        )
        self.assertTrue(
            Notification.objects.filter(
                kind="leave",
                role="owner",
            ).exists()
        )
