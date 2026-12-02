from django.shortcuts import render

# Create your views here.
"""API views for Emergency Contacts, SOS Alerts, Nearby Services, Safety Reports, and Admin Management."""

import requests
from django.contrib.auth import get_user_model
from django.db.models import Q
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsOwnerOrAdmin
from .models import EmergencyContact, SOSAlert, SafetyReport
from .serializers import (
    AdminSOSAlertUpdateSerializer, AdminSafetyReportUpdateSerializer,
    EmergencyContactSerializer, EmergencySMSSerializer,
    SOSAlertSerializer, SOSStatusUpdateSerializer, SafetyReportSerializer,
)
from .services import dispatch_sos_sms, fetch_nearby_services, reverse_geocode_coordinates

User = get_user_model()


class UserDashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        contacts = EmergencyContact.objects.filter(user=user)
        alerts = SOSAlert.objects.filter(user=user)
        reports = SafetyReport.objects.filter(user=user)
        return Response({
            "counts": {
                "emergency_contacts": contacts.count(),
                "total_sos_alerts": alerts.count(),
                "active_sos_alerts": alerts.filter(status="active").count(),
                "safety_reports": reports.count(),
                "pending_reports": reports.filter(status="pending").count(),
            },
            "recent_contacts": EmergencyContactSerializer(contacts[:5], many=True).data,
            "recent_alerts": SOSAlertSerializer(alerts[:5], many=True).data,
            "recent_reports": SafetyReportSerializer(reports[:5], many=True).data,
        })


class EmergencyContactListCreateView(generics.ListCreateAPIView):
    serializer_class = EmergencyContactSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return EmergencyContact.objects.filter(user=self.request.user)


class EmergencyContactDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = EmergencyContactSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        return EmergencyContact.objects.all() if self.request.user.is_staff else EmergencyContact.objects.filter(user=self.request.user)


class SOSAlertListCreateView(generics.ListCreateAPIView):
    serializer_class = SOSAlertSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return SOSAlert.objects.filter(user=self.request.user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user
        contacts = list(EmergencyContact.objects.filter(user=user))
        latitude = serializer.validated_data.get("latitude")
        longitude = serializer.validated_data.get("longitude")
        location_address = serializer.validated_data.get("location_address", "")
        message = serializer.validated_data.get("message", "Emergency! I need immediate help.")

        if latitude is not None and longitude is not None:
            user.last_known_lat = latitude
            user.last_known_lng = longitude
            user.last_location_updated_at = timezone.now()
            user.save(update_fields=["last_known_lat", "last_known_lng", "last_location_updated_at"])

        sms_summary = dispatch_sos_sms(user=user, contacts=contacts, message=message, latitude=latitude, longitude=longitude, location_address=location_address)
        alert = SOSAlert.objects.create(
            user=user, latitude=latitude, longitude=longitude, location_address=location_address,
            message=message, notified_contacts_count=len(contacts), sms_dispatch_summary=sms_summary,
        )
        return Response(self.get_serializer(alert).data, status=status.HTTP_201_CREATED)


class SOSAlertDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        return SOSAlert.objects.all() if self.request.user.is_staff else SOSAlert.objects.filter(user=self.request.user)

    def get_serializer_class(self):
        return SOSStatusUpdateSerializer if self.request.method in ("PUT", "PATCH") else SOSAlertSerializer

    def perform_update(self, serializer):
        new_status = serializer.validated_data.get("status")
        resolved_at = timezone.now() if new_status in ("resolved", "false_alarm") else None
        serializer.save(resolved_at=resolved_at)


class EmergencySMSDispatchView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = EmergencySMSSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        contacts_qs = EmergencyContact.objects.filter(user=request.user)
        if serializer.validated_data.get("contact_ids"):
            contacts_qs = contacts_qs.filter(id__in=serializer.validated_data["contact_ids"])
        summary = dispatch_sos_sms(
            user=request.user, contacts=list(contacts_qs),
            message=serializer.validated_data["message"],
            latitude=serializer.validated_data.get("latitude"),
            longitude=serializer.validated_data.get("longitude"),
            location_address=serializer.validated_data.get("location_address", ""),
        )
        return Response(summary, status=status.HTTP_200_OK)


class NearbyServicesView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        category = request.query_params.get("category", "").strip()
        if category not in ("hospital", "police", "bus_stop"):
            return Response({"detail": "category must be one of: hospital, police, bus_stop."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            lat_f = float(request.query_params.get("lat"))
            lng_f = float(request.query_params.get("lng"))
            radius_m = max(500, min(int(request.query_params.get("radius", "5000")), 25000))
        except (TypeError, ValueError):
            return Response({"detail": "Valid numeric lat, lng, and radius query parameters are required."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            results = fetch_nearby_services(category, lat_f, lng_f, radius_m)
        except requests.RequestException as exc:
            return Response({"detail": "Unable to reach OpenStreetMap Overpass service right now.", "error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)
        return Response({"category": category, "latitude": lat_f, "longitude": lng_f, "radius_meters": radius_m, "count": len(results), "results": results})


class ReverseGeocodeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        try:
            lat_f = float(request.query_params.get("lat"))
            lng_f = float(request.query_params.get("lng"))
        except (TypeError, ValueError):
            return Response({"detail": "Valid numeric lat and lng parameters are required."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(reverse_geocode_coordinates(lat_f, lng_f))
        except requests.RequestException as exc:
            return Response({"detail": "Reverse geocoding service unavailable.", "error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)


class SafetyReportListCreateView(generics.ListCreateAPIView):
    serializer_class = SafetyReportSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return SafetyReport.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class SafetyReportDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = SafetyReportSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        return SafetyReport.objects.all() if self.request.user.is_staff else SafetyReport.objects.filter(user=self.request.user)

    def update(self, request, *args, **kwargs):
        report = self.get_object()
        if not request.user.is_staff and report.status != "pending":
            return Response({"detail": "Only pending reports can be edited."}, status=status.HTTP_400_BAD_REQUEST)
        return super().update(request, *args, **kwargs)


class AdminDashboardStatsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        return Response({
            "stats": {
                "total_users": User.objects.count(),
                "active_users": User.objects.filter(is_active=True).count(),
                "total_contacts": EmergencyContact.objects.count(),
                "total_sos": SOSAlert.objects.count(),
                "active_sos": SOSAlert.objects.filter(status="active").count(),
                "resolved_sos": SOSAlert.objects.filter(status="resolved").count(),
                "total_reports": SafetyReport.objects.count(),
                "pending_reports": SafetyReport.objects.filter(status="pending").count(),
                "critical_reports": SafetyReport.objects.filter(severity__in=["high", "critical"], status__in=["pending", "under_review"]).count(),
            },
            "recent_sos": SOSAlertSerializer(SOSAlert.objects.select_related("user")[:6], many=True).data,
            "recent_reports": SafetyReportSerializer(SafetyReport.objects.select_related("user")[:6], many=True).data,
        })


class AdminSOSAlertListView(generics.ListAPIView):
    serializer_class = SOSAlertSerializer
    permission_classes = [permissions.IsAdminUser]

    def get_queryset(self):
        qs = SOSAlert.objects.select_related("user").all()
        if st := self.request.query_params.get("status", "").strip():
            qs = qs.filter(status=st)
        if search := self.request.query_params.get("search", "").strip():
            qs = qs.filter(Q(user__full_name__icontains=search) | Q(user__email__icontains=search) | Q(location_address__icontains=search) | Q(message__icontains=search))
        return qs


class AdminSOSAlertDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [permissions.IsAdminUser]
    queryset = SOSAlert.objects.select_related("user").all()

    def get_serializer_class(self):
        return AdminSOSAlertUpdateSerializer if self.request.method in ("PUT", "PATCH") else SOSAlertSerializer

    def perform_update(self, serializer):
        new_status = serializer.validated_data.get("status")
        resolved_at = timezone.now() if new_status in ("resolved", "false_alarm") else None
        serializer.save(resolved_at=resolved_at)


class AdminSafetyReportListView(generics.ListAPIView):
    serializer_class = SafetyReportSerializer
    permission_classes = [permissions.IsAdminUser]

    def get_queryset(self):
        qs = SafetyReport.objects.select_related("user").all()
        if st := self.request.query_params.get("status", "").strip():
            qs = qs.filter(status=st)
        if sev := self.request.query_params.get("severity", "").strip():
            qs = qs.filter(severity=sev)
        if cat := self.request.query_params.get("category", "").strip():
            qs = qs.filter(category=cat)
        if search := self.request.query_params.get("search", "").strip():
            qs = qs.filter(Q(title__icontains=search) | Q(location_name__icontains=search) | Q(description__icontains=search) | Q(user__email__icontains=search))
        return qs


class AdminSafetyReportDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [permissions.IsAdminUser]
    queryset = SafetyReport.objects.select_related("user").all()

    def get_serializer_class(self):
        return AdminSafetyReportUpdateSerializer if self.request.method in ("PUT", "PATCH") else SafetyReportSerializer