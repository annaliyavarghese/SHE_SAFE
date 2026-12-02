from django.contrib import admin

# Register your models here.
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("email", "full_name", "phone_number", "is_staff", "is_active", "date_joined")
    search_fields = ("email", "full_name", "username", "phone_number")
    ordering = ("-date_joined",)
    fieldsets = BaseUserAdmin.fieldsets + (
        ("Safety Profile", {
            "fields": (
                "full_name", "phone_number", "address", "blood_group",
                "emergency_note", "last_known_lat", "last_known_lng", "last_location_updated_at",
            )
        }),
    )