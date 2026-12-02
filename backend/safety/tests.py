"""Tests for Emergency Contacts, SOS Alerts, Safety Reports, Nearby Services, and Admin endpoints."""

from unittest.mock import MagicMock, patch
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import EmergencyContact, SOSAlert, SafetyReport

User = get_user_model()


class SafetyAPITestCase(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="meera",
            email="meera@example.com",
            full_name="Meera Patel",
            phone_number="+919988776655",
            password="SafePassword123!",
        )
        self.other_user = User.objects.create_user(
            username="kavya",
            email="kavya@example.com",
            full_name="Kavya Rao",
            password="SafePassword123!",
        )
        self.admin = User.objects.create_user(
            username="admin_shesafe",
            email="admin@shesafe.org",
            full_name="SheSafe Admin",
            password="AdminPassword123!",
            is_staff=True,
        )

    def test_emergency_contacts_crud_and_isolation(self):
        self.client.force_authenticate(user=self.user)
        create_res = self.client.post(
            reverse("contact-list-create"),
            {
                "name": "Mom",
                "relationship": "family",
                "phone_number": "+919000011111",
                "is_primary": True,
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        contact_id = create_res.data["id"]

        self.client.force_authenticate(user=self.other_user)
        other_res = self.client.get(reverse("contact-detail", kwargs={"pk": contact_id}))
        self.assertEqual(other_res.status_code, status.HTTP_404_NOT_FOUND)

        self.client.force_authenticate(user=self.user)
        patch_res = self.client.patch(
            reverse("contact-detail", kwargs={"pk": contact_id}),
            {"name": "Mother"},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data["name"], "Mother")

    def test_sos_alert_creation_and_admin_resolution(self):
        EmergencyContact.objects.create(
            user=self.user,
            name="Sister",
            relationship="family",
            phone_number="+919111122222",
            is_primary=True,
        )
        self.client.force_authenticate(user=self.user)
        sos_res = self.client.post(
            reverse("sos-list-create"),
            {
                "latitude": "12.971599",
                "longitude": "77.594566",
                "location_address": "MG Road, Bengaluru",
                "message": "Need help urgently!",
            },
            format="json",
        )
        self.assertEqual(sos_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(sos_res.data["notified_contacts_count"], 1)
        sos_id = sos_res.data["id"]

        self.client.force_authenticate(user=self.admin)
        admin_res = self.client.patch(
            reverse("admin-sos-detail", kwargs={"pk": sos_id}),
            {"status": "dispatched", "admin_notes": "Local patrol notified."},
            format="json",
        )
        self.assertEqual(admin_res.status_code, status.HTTP_200_OK)
        self.assertEqual(admin_res.data["status"], "dispatched")

    def test_safety_reports_and_admin_dashboard(self):
        self.client.force_authenticate(user=self.user)
        rep_res = self.client.post(
            reverse("report-list-create"),
            {
                "title": "Broken street lights near bus stop",
                "category": "poor_lighting",
                "severity": "high",
                "description": "The entire stretch has no working lights after 7 PM.",
                "location_name": "Indiranagar 100ft Road",
                "latitude": "12.978369",
                "longitude": "77.640836",
            },
            format="json",
        )
        self.assertEqual(rep_res.status_code, status.HTTP_201_CREATED)
        report_id = rep_res.data["id"]

        self.client.force_authenticate(user=self.admin)
        dash_res = self.client.get(reverse("admin-dashboard"))
        self.assertEqual(dash_res.status_code, status.HTTP_200_OK)
        self.assertEqual(dash_res.data["stats"]["total_reports"], 1)

        update_res = self.client.patch(
            reverse("admin-report-detail", kwargs={"pk": report_id}),
            {"status": "under_review", "admin_notes": "Forwarded to municipal ward."},
            format="json",
        )
        self.assertEqual(update_res.status_code, status.HTTP_200_OK)
        self.assertEqual(SafetyReport.objects.get(pk=report_id).status, "under_review")

    @patch("safety.services.requests.post")
    def test_nearby_services_overpass_proxy(self, mock_post):
        mock_response = MagicMock()
        mock_response.json.return_value = {
            "elements": [
                {
                    "type": "node",
                    "id": 101,
                    "lat": 12.972,
                    "lon": 77.595,
                    "tags": {"name": "City General Hospital", "amenity": "hospital"},
                }
            ]
        }
        mock_response.raise_for_status.return_value = None
        mock_post.return_value = mock_response

        self.client.force_authenticate(user=self.user)
        res = self.client.get(
            reverse("nearby-services"),
            {"category": "hospital", "lat": "12.9716", "lng": "77.5946", "radius": "3000"},
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["count"], 1)
        self.assertEqual(res.data["results"][0]["name"], "City General Hospital")
