"""Serializers for user registration, authentication, profile, and admin management."""

import re
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()
PHONE_REGEX = re.compile(r"^\+?[0-9\s\-()]{7,20}$")


def get_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {"refresh": str(refresh), "access": str(refresh.access_token)}


class UserProfileSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id", "username", "email", "full_name", "phone_number",
            "address", "blood_group", "emergency_note",
            "last_known_lat", "last_known_lng", "last_location_updated_at",
            "is_staff", "is_superuser", "is_active", "role",
            "date_joined", "updated_at",
        )
        read_only_fields = (
            "id", "is_staff", "is_superuser", "is_active", "role",
            "date_joined", "updated_at", "last_location_updated_at",
        )

    def get_role(self, obj):
        return "admin" if obj.is_staff else "user"

    def validate_phone_number(self, value):
        if value and not PHONE_REGEX.match(value.strip()):
            raise serializers.ValidationError("Enter a valid phone number (7-20 digits).")
        return value.strip()


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    confirm_password = serializers.CharField(write_only=True, required=True)
    username = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ("id", "username", "email", "full_name", "phone_number", "password", "confirm_password")

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return normalized

    def validate_phone_number(self, value):
        if value and not PHONE_REGEX.match(value.strip()):
            raise serializers.ValidationError("Enter a valid phone number (7-20 digits).")
        return value.strip()

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return attrs

    def _generate_unique_username(self, email):
        base = re.sub(r"[^a-zA-Z0-9_]", "", email.split("@")[0]) or "shesafe_user"
        candidate = base[:30]
        counter = 1
        while User.objects.filter(username__iexact=candidate).exists():
            suffix = f"_{counter}"
            candidate = f"{base[: 30 - len(suffix)]}{suffix}"
            counter += 1
        return candidate

    def create(self, validated_data):
        validated_data.pop("confirm_password")
        password = validated_data.pop("password")
        username = (validated_data.get("username") or "").strip()
        if not username:
            username = self._generate_unique_username(validated_data["email"])
        validated_data["username"] = username
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.CharField(required=True)
    password = serializers.CharField(write_only=True, required=True)

    def validate(self, attrs):
        identifier = attrs.get("email", "").strip()
        password = attrs.get("password", "")
        user = None
        if "@" in identifier:
            matched_user = User.objects.filter(email__iexact=identifier).first()
            if matched_user:
                user = authenticate(email=matched_user.email, password=password)
        else:
            matched_user = User.objects.filter(username__iexact=identifier).first()
            if matched_user:
                user = authenticate(email=matched_user.email, password=password)

        if not user:
            raise serializers.ValidationError("Invalid email/username or password.")
        if not user.is_active:
            raise serializers.ValidationError("This account has been deactivated. Contact an administrator.")
        attrs["user"] = user
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True, required=True)
    new_password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    confirm_password = serializers.CharField(write_only=True, required=True)

    def validate_old_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def validate(self, attrs):
        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "New passwords do not match."})
        if attrs["old_password"] == attrs["new_password"]:
            raise serializers.ValidationError({"new_password": "New password must be different from the current password."})
        return attrs


class LocationUpdateSerializer(serializers.Serializer):
    latitude = serializers.DecimalField(max_digits=9, decimal_places=6, min_value=-90, max_value=90)
    longitude = serializers.DecimalField(max_digits=9, decimal_places=6, min_value=-180, max_value=180)


class AdminUserSerializer(serializers.ModelSerializer):
    contacts_count = serializers.IntegerField(read_only=True)
    sos_count = serializers.IntegerField(read_only=True)
    reports_count = serializers.IntegerField(read_only=True)
    role = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id", "username", "email", "full_name", "phone_number", "blood_group",
            "is_active", "is_staff", "role", "date_joined", "last_login",
            "contacts_count", "sos_count", "reports_count",
        )
        read_only_fields = ("id", "username", "email", "date_joined", "last_login")

    def get_role(self, obj):
        return "admin" if obj.is_staff else "user"