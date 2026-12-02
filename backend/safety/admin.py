from django.contrib import admin

# Register your models here.
from django.contrib import admin
from .models import EmergencyContact, SOSAlert, SafetyReport


@admin.register(EmergencyContact)
class EmergencyContactAdmin(admin.ModelAdmin):
    list_display = ("name", "phone_number", "relationship", "user", "is_primary", "created_at")
    search_fields = ("name", "phone_number", "user__email")
    list_filter = ("relationship", "is_primary")


@admin.register(SOSAlert)
class SOSAlertAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "status", "notified_contacts_count", "created_at")
    search_fields = ("user__email", "user__full_name", "location_address")
    list_filter = ("status", "created_at")


@admin.register(SafetyReport)
class SafetyReportAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "severity", "status", "user", "created_at")
    search_fields = ("title", "location_name", "user__email")
    list_filter = ("category", "severity", "status")