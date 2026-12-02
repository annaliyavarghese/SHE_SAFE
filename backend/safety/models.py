from django.db import models

# Create your models here.
"""Models for Emergency Contacts, SOS Alerts, and Safety Reports."""

from django.conf import settings
from django.db import models


class EmergencyContact(models.Model):
    RELATIONSHIP_CHOICES = [
        ("family", "Family"), ("friend", "Friend"), ("partner", "Partner"),
        ("colleague", "Colleague"), ("guardian", "Guardian"), ("other", "Other"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="emergency_contacts")
    name = models.CharField(max_length=120)
    relationship = models.CharField(max_length=30, choices=RELATIONSHIP_CHOICES, default="family")
    phone_number = models.CharField(max_length=20)
    email = models.EmailField(blank=True)
    is_primary = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-is_primary", "name"]
        unique_together = ("user", "phone_number")

    def __str__(self):
        return f"{self.name} ({self.phone_number})"


class SOSAlert(models.Model):
    STATUS_CHOICES = [
        ("active", "Active"), ("acknowledged", "Acknowledged"),
        ("dispatched", "Help Dispatched"), ("resolved", "Resolved"),
        ("false_alarm", "False Alarm"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="sos_alerts")
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    location_address = models.CharField(max_length=300, blank=True)
    message = models.TextField(default="Emergency! I need immediate help.")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="active")
    notified_contacts_count = models.PositiveIntegerField(default=0)
    sms_dispatch_summary = models.JSONField(default=dict, blank=True)
    admin_notes = models.TextField(blank=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    @property
    def maps_url(self):
        if self.latitude is not None and self.longitude is not None:
            return f"https://www.google.com/maps?q={self.latitude},{self.longitude}"
        return ""

    def __str__(self):
        return f"SOS #{self.id} by {self.user.email} ({self.status})"


class SafetyReport(models.Model):
    CATEGORY_CHOICES = [
        ("harassment", "Harassment"), ("poor_lighting", "Poor Street Lighting"),
        ("unsafe_area", "Unsafe Area / Route"), ("stalking", "Stalking / Following"),
        ("suspicious_activity", "Suspicious Activity"),
        ("transport_issue", "Public Transport Safety"), ("other", "Other"),
    ]
    SEVERITY_CHOICES = [("low", "Low"), ("medium", "Medium"), ("high", "High"), ("critical", "Critical")]
    STATUS_CHOICES = [
        ("pending", "Pending Review"), ("under_review", "Under Review"),
        ("resolved", "Resolved"), ("dismissed", "Dismissed"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="safety_reports")
    title = models.CharField(max_length=180)
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES, default="unsafe_area")
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES, default="medium")
    description = models.TextField()
    location_name = models.CharField(max_length=255)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    admin_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} [{self.severity}] ({self.status})"