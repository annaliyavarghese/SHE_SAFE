from django.urls import path
from .views import (
    AdminDashboardStatsView, AdminSOSAlertDetailView, AdminSOSAlertListView,
    AdminSafetyReportDetailView, AdminSafetyReportListView,
    EmergencyContactDetailView, EmergencyContactListCreateView,
    EmergencySMSDispatchView, NearbyServicesView, ReverseGeocodeView,
    SOSAlertDetailView, SOSAlertListCreateView,
    SafetyReportDetailView, SafetyReportListCreateView, UserDashboardView,
)

urlpatterns = [
    path("dashboard/", UserDashboardView.as_view(), name="user-dashboard"),
    path("contacts/", EmergencyContactListCreateView.as_view(), name="contact-list-create"),
    path("contacts/<int:pk>/", EmergencyContactDetailView.as_view(), name="contact-detail"),
    path("sos/", SOSAlertListCreateView.as_view(), name="sos-list-create"),
    path("sos/<int:pk>/", SOSAlertDetailView.as_view(), name="sos-detail"),
    path("sos/send-sms/", EmergencySMSDispatchView.as_view(), name="sos-send-sms"),
    path("services/nearby/", NearbyServicesView.as_view(), name="nearby-services"),
    path("services/reverse-geocode/", ReverseGeocodeView.as_view(), name="reverse-geocode"),
    path("reports/", SafetyReportListCreateView.as_view(), name="report-list-create"),
    path("reports/<int:pk>/", SafetyReportDetailView.as_view(), name="report-detail"),
    path("admin/dashboard/", AdminDashboardStatsView.as_view(), name="admin-dashboard"),
    path("admin/sos/", AdminSOSAlertListView.as_view(), name="admin-sos-list"),
    path("admin/sos/<int:pk>/", AdminSOSAlertDetailView.as_view(), name="admin-sos-detail"),
    path("admin/reports/", AdminSafetyReportListView.as_view(), name="admin-report-list"),
    path("admin/reports/<int:pk>/", AdminSafetyReportDetailView.as_view(), name="admin-report-detail"),
]