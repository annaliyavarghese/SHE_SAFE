import { useEffect, useState } from "react";
import { KeyRound, Save, UserCheck } from "lucide-react";
import { changePassword, updateProfile } from "../api/auth";
import { extractErrorMessage } from "../api/axios";
import { useAuth } from "../context/AuthContext";

export default function ProfilePage() {
  const { user, setUser } = useAuth();

  const [profileForm, setProfileForm] = useState({
    full_name: "", phone_number: "", address: "", blood_group: "", emergency_note: "",
  });
  const [pwdForm, setPwdForm] = useState({ old_password: "", new_password: "", confirm_password: "" });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [pwdMsg, setPwdMsg] = useState("");
  const [pwdErr, setPwdErr] = useState("");

  useEffect(() => {
    if (user) {
      setProfileForm({
        full_name: user.full_name || "",
        phone_number: user.phone_number || "",
        address: user.address || "",
        blood_group: user.blood_group || "",
        emergency_note: user.emergency_note || "",
      });
    }
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");
    setSavingProfile(true);
    try {
      const res = await updateProfile(profileForm);
      setUser(res.data);
      setProfileMsg("Profile updated successfully.");
    } catch (err) {
      setProfileErr(extractErrorMessage(err, "Failed to update profile."));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwdMsg("");
    setPwdErr("");
    if (pwdForm.new_password !== pwdForm.confirm_password) {
      setPwdErr("New passwords do not match.");
      return;
    }
    setSavingPwd(true);
    try {
      await changePassword(pwdForm);
      setPwdMsg("Password changed successfully.");
      setPwdForm({ old_password: "", new_password: "", confirm_password: "" });
    } catch (err) {
      setPwdErr(extractErrorMessage(err, "Unable to change password."));
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">User Profile &amp; Security</h1>
          <p className="page-subtitle">Keep your personal details, medical emergency notes, and password up to date.</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><UserCheck size={19} color="var(--rose-600)" /> Profile Information</h2>
            <span className="badge badge-rose">{user?.email}</span>
          </div>

          {profileErr && <div className="alert alert-error">{profileErr}</div>}
          {profileMsg && <div className="alert alert-success">{profileMsg}</div>}

          <form onSubmit={handleProfileSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="prof-name">Full Name</label>
              <input id="prof-name" type="text" className="form-control" required value={profileForm.full_name}
                onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })} />
            </div>

            <div className="grid-2" style={{ gap: "12px" }}>
              <div className="form-group">
                <label className="form-label" htmlFor="prof-phone">Phone Number</label>
                <input id="prof-phone" type="tel" className="form-control" value={profileForm.phone_number}
                  onChange={(e) => setProfileForm({ ...profileForm, phone_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="prof-blood">Blood Group</label>
                <select id="prof-blood" className="form-control" value={profileForm.blood_group}
                  onChange={(e) => setProfileForm({ ...profileForm, blood_group: e.target.value })}>
                  <option value="">Select</option>
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prof-addr">Home / Primary Address</label>
              <textarea id="prof-addr" className="form-control" rows={2} value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prof-note">Medical / Emergency Note</label>
              <textarea id="prof-note" className="form-control" rows={2} placeholder="Allergies, medical conditions, or critical responder notes"
                value={profileForm.emergency_note} onChange={(e) => setProfileForm({ ...profileForm, emergency_note: e.target.value })} />
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              <Save size={16} /> {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><KeyRound size={19} color="var(--rose-600)" /> Change Password</h2>
          </div>

          {pwdErr && <div className="alert alert-error">{pwdErr}</div>}
          {pwdMsg && <div className="alert alert-success">{pwdMsg}</div>}

          <form onSubmit={handlePasswordSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="old-pwd">Current Password</label>
              <input id="old-pwd" type="password" className="form-control" required value={pwdForm.old_password}
                onChange={(e) => setPwdForm({ ...pwdForm, old_password: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="new-pwd">New Password (min 8 characters)</label>
              <input id="new-pwd" type="password" className="form-control" required minLength={8} value={pwdForm.new_password}
                onChange={(e) => setPwdForm({ ...pwdForm, new_password: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="confirm-pwd">Confirm New Password</label>
              <input id="confirm-pwd" type="password" className="form-control" required minLength={8} value={pwdForm.confirm_password}
                onChange={(e) => setPwdForm({ ...pwdForm, confirm_password: e.target.value })} />
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingPwd}>
              <KeyRound size={16} /> {savingPwd ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}