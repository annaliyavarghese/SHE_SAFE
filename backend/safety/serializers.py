"""Serializers for Emergency Contacts, SOS Alerts, and Safety Reports."""

import re
from rest_framework import serializers
from .models import EmergencyContact, SOSAlert, SafetyReport

PHONE_REGEX = re.compile(r"^\+?[0-9\s\-()]{7,20}$")


class EmergencyContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmergencyContact
        fields = ("id", "name", "relationship", "phone_number", "email", "is_primary", "created_at", "updated_at")
        read_only_fields = ("id", "created_at", "updated_at")

    def validate_phone_number(self, value):
        cleaned = value.strip()
        if not PHONE_REGEX.match(cleaned):
            raise serializers.ValidationError("Enter a valid phone number (7-20 digits).")
        user = self.context["request"].user
        qs = EmergencyContact.objects.filter(user=user, phone_number=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("This phone number is already in your emergency contacts.")
        return cleaned

    def create(self, validated_data):
        user = self.context["request"].user
        if validated_data.get("is_primary"):
            EmergencyContact.objects.filter(user=user, is_primary=True).update(is_primary=False)
        return EmergencyContact.objects.create(user=user, **validated_data)

    def update(self, instance, validated_data):
        if validated_data.get("is_primary"):
            EmergencyContact.objects.filter(user=instance.user, is_primary=True).exclude(pk=instance.pk).update(is_primary=False)
        return super().update(instance, validated_data)


class SOSAlertSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.full_name", read_only=True)
    user_email = serializers.EmailField(source="user.email", read_only=True)
    user_phone = serializers.CharField(source="user.phone_number", read_only=True)
    maps_url = serializers.CharField(read_only=True)

    class Meta:
        model = SOSAlert
        fields = (
            "id", "user", "user_name", "user_email", "user_phone",
            "latitude", "longitude", "location_address", "message", "status",
            "notified_contacts_count", "sms_dispatch_summary", "admin_notes",
            "maps_url", "resolved_at", "created_at", "updated_at",
        )
        read_only_fields = (
            "id", "user", "notified_contacts_count", "sms_dispatch_summary",
            "admin_notes", "resolved_at", "created_at", "updated_at",
        )


class SOSStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = SOSAlert
        fields = ("status",)

    def validate_status(self, value):
        if value not in ("resolved", "false_alarm"):
            raise serializers.ValidationError("Users can only mark an SOS alert as resolved or false_alarm.")
        return value


class AdminSOSAlertUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = SOSAlert
        fields = ("status", "admin_notes")


class EmergencySMSSerializer(serializers.Serializer):
    message = serializers.CharField(max_length=500, required=False, default="Emergency! Please help me immediately.")
    latitude = serializers.DecimalField(max_digits=9, decimal_places=6, required=False, allow_null=True)
    longitude = serializers.DecimalField(max_digits=9, decimal_places=6, required=False, allow_null=True)
    location_address = serializers.CharField(max_length=300, required=False, allow_blank=True, default="")
    contact_ids = serializers.ListField(child=serializers.IntegerField(), required=False, allow_empty=True)


class SafetyReportSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.full_name", read_only=True)
    user_email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = SafetyReport
        fields = (
            "id", "user", "user_name", "user_email", "title", "category",
            "severity", "description", "location_name", "latitude", "longitude",
            "status", "admin_notes", "created_at", "updated_at",
        )
        read_only_fields = ("id", "user", "status", "admin_notes", "created_at", "updated_at")


class AdminSafetyReportUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = SafetyReport
        fields = ("status", "admin_notes")