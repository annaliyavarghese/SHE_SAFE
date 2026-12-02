"""Tests for accounts authentication, profile, password change, and admin user management."""

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class AccountsAPITestCase(APITestCase):
    def setUp(self):
        self.register_url = reverse("auth-register")
        self.login_url = reverse("auth-login")
        self.profile_url = reverse("auth-profile")
        self.location_url = reverse("auth-profile-location")
        self.change_password_url = reverse("auth-change-password")
        self.admin_users_url = reverse("admin-user-list")

        self.user = User.objects.create_user(
            username="ananya",
            email="ananya@example.com",
            full_name="Ananya Sharma",
            phone_number="+919876543210",
            password="StrongPassword123!",
        )
        self.admin = User.objects.create_user(
            username="admin_user",
            email="admin@shesafe.org",
            full_name="SheSafe Admin",
            password="AdminPassword123!",
            is_staff=True,
            is_superuser=True,
        )

    def test_register_and_jwt_login(self):
        res = self.client.post(
            self.register_url,
            {
                "email": "priya@example.com",
                "full_name": "Priya Nair",
                "phone_number": "+919123456780",
                "password": "SafePassword123!",
                "confirm_password": "SafePassword123!",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", res.data["tokens"])
        self.assertEqual(res.data["user"]["email"], "priya@example.com")

        login_res = self.client.post(
            self.login_url,
            {"email": "priya@example.com", "password": "SafePassword123!"},
            format="json",
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        self.assertIn("access", login_res.data["tokens"])

    def test_profile_update_and_location(self):
        self.client.force_authenticate(user=self.user)
        res = self.client.patch(
            self.profile_url,
            {"blood_group": "O+", "address": "MG Road, Bengaluru"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["blood_group"], "O+")

        loc_res = self.client.post(
            self.location_url,
            {"latitude": "12.971599", "longitude": "77.594566"},
            format="json",
        )
        self.assertEqual(loc_res.status_code, status.HTTP_200_OK)
        self.assertEqual(str(loc_res.data["last_known_lat"]), "12.971599")

    def test_change_password(self):
        self.client.force_authenticate(user=self.user)
        res = self.client.post(
            self.change_password_url,
            {
                "old_password": "StrongPassword123!",
                "new_password": "NewStrongPassword456!",
                "confirm_password": "NewStrongPassword456!",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("NewStrongPassword456!"))

    def test_admin_user_management_permissions(self):
        self.client.force_authenticate(user=self.user)
        forbidden = self.client.get(self.admin_users_url)
        self.assertEqual(forbidden.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.admin)
        allowed = self.client.get(self.admin_users_url)
        self.assertEqual(allowed.status_code, status.HTTP_200_OK)

        detail_url = reverse("admin-user-detail", kwargs={"pk": self.user.id})
        deactivate = self.client.patch(detail_url, {"is_active": False}, format="json")
        self.assertEqual(deactivate.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertFalse(self.user.is_active)
