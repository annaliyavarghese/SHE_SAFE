import { useEffect, useState } from "react";
import { Edit2, MessageSquare, PhoneCall, Plus, Star, Trash2 } from "lucide-react";
import { extractErrorMessage } from "../api/axios";
import { createContact, deleteContact, fetchContacts, updateContact } from "../api/contacts";

const EMPTY_FORM = { name: "", relationship: "family", phone_number: "", email: "", is_primary: false };

export default function ContactsPage() {
  const [contacts, setContacts] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadContacts = async () => {
    setLoading(true);
    try {
      const res = await fetchContacts();
      setContacts(res.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load emergency contacts."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadContacts(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      if (editingId) {
        await updateContact(editingId, form);
        setSuccess("Emergency contact updated.");
      } else {
        await createContact(form);
        setSuccess("Emergency contact added.");
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      loadContacts();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to save emergency contact."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (contact) => {
    setEditingId(contact.id);
    setForm({
      name: contact.name,
      relationship: contact.relationship,
      phone_number: contact.phone_number,
      email: contact.email || "",
      is_primary: Boolean(contact.is_primary),
    });
    setError("");
    setSuccess("");
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Remove ${name} from your emergency contacts?`)) return;
    setError("");
    try {
      await deleteContact(id);
      setSuccess("Contact removed.");
      loadContacts();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to delete contact."));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Emergency Contacts</h1>
          <p className="page-subtitle">Manage trusted contacts who receive your SOS alerts, emergency SMS, and quick calls.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Plus size={19} color="var(--rose-600)" />
              {editingId ? "Edit Emergency Contact" : "Add Emergency Contact"}
            </h2>
            {editingId && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}>
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="contact-name">Contact Name</label>
              <input id="contact-name" type="text" className="form-control" required placeholder="e.g., Priya Sharma"
                value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="contact-rel">Relationship</label>
              <select id="contact-rel" className="form-control" value={form.relationship}
                onChange={(e) => setForm({ ...form, relationship: e.target.value })}>
                <option value="family">Family</option>
                <option value="friend">Friend</option>
                <option value="partner">Partner</option>
                <option value="guardian">Guardian</option>
                <option value="colleague">Colleague</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="contact-phone">Phone Number</label>
              <input id="contact-phone" type="tel" className="form-control" required placeholder="+91 9876543210"
                value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="contact-email">Email (Optional)</label>
              <input id="contact-email" type="email" className="form-control" placeholder="contact@example.com"
                value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontSize: "0.9rem", fontWeight: 600 }}>
                <input type="checkbox" checked={form.is_primary} onChange={(e) => setForm({ ...form, is_primary: e.target.checked })} />
                Set as Primary Emergency Contact
              </label>
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : editingId ? "Update Contact" : "Add Contact"}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header"><h2 className="card-title">Saved Contacts ({contacts.length})</h2></div>
          {loading ? (
            <p style={{ color: "var(--text-muted)" }}>Loading contacts...</p>
          ) : contacts.length === 0 ? (
            <p style={{ color: "var(--text-muted)" }}>No emergency contacts saved yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {contacts.map((contact) => (
                <div key={contact.id} style={{ padding: "14px", borderRadius: "12px", border: "1px solid var(--border-soft)", background: contact.is_primary ? "var(--rose-50)" : "var(--white)" }}>
                  <div style={{ marginBottom: "10px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "1rem" }}>
                      {contact.name}
                      {contact.is_primary && <span className="badge badge-rose"><Star size={12} /> Primary</span>}
                    </div>
                    <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "2px" }}>
                      {contact.relationship} • {contact.phone_number}{contact.email ? ` • ${contact.email}` : ""}
                    </div>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    <a href={`tel:${contact.phone_number}`} className="btn btn-primary btn-sm"><PhoneCall size={14} /> Call</a>
                    <a href={`sms:${contact.phone_number}`} className="btn btn-secondary btn-sm"><MessageSquare size={14} /> SMS</a>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleEdit(contact)}><Edit2 size={14} /> Edit</button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(contact.id, contact.name)}><Trash2 size={14} /> Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}