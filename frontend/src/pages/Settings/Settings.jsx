import { useEffect, useState } from "react";
import {
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  Mail,
  ShieldCheck,
  BadgeCheck,
  IdCard,
  RefreshCw,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import authService from "../../services/authService";

import styles from "./Settings.module.css";

function Settings() {
  const { user, setUser } = useAuth();

  const [profile, setProfile] = useState(user || null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [changingPassword, setChangingPassword] = useState(false);

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });

  const [message, setMessage] = useState({
    type: "",
    text: "",
  });

  const canEditProfile = ["ADMIN", "MANAGER", "SUPERVISOR"].includes(
    user?.role
  );

  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [profileForm, setProfileForm] = useState({
    full_name: "",
    email: "",
  });

  // ==========================================
  // FETCH CURRENT USER PROFILE
  // ==========================================
 const fetchProfile = async () => {
   try {
     setLoadingProfile(true);
     setMessage({ type: "", text: "" });

     const response = await authService.getProfile();

     const currentUser =
       response?.data?.user ?? response?.data ?? response?.user;

     if (!currentUser?.id) {
       throw new Error("Unable to retrieve profile information.");
     }

     setProfile(currentUser);

     setProfileForm({
       full_name: currentUser.full_name || "",
       email: currentUser.email || "",
     });

     if (typeof setUser === "function") {
       setUser(currentUser);
     }

     localStorage.setItem("user", JSON.stringify(currentUser));
   } catch (error) {
     console.error("Profile error:", error.response?.data || error.message);

     setMessage({
       type: "error",
       text: error.response?.data?.message || "Unable to load profile.",
     });
   } finally {
     setLoadingProfile(false);
   }
 };

 const handleProfileInputChange = (e) => {
   const { name, value } = e.target;

   setProfileForm((previous) => ({
     ...previous,
     [name]: value,
   }));
 };

 const handleProfileSubmit = async (e) => {
   e.preventDefault();

   setMessage({ type: "", text: "" });

   if (!profileForm.full_name.trim() || !profileForm.email.trim()) {
     setMessage({
       type: "error",
       text: "Full name and email are required.",
     });
     return;
   }

   try {
     setSavingProfile(true);

     const response = await authService.updateProfile(profileForm);

     if (!response.success) {
       throw new Error(response.message || "Unable to update profile.");
     }

     const updatedUser = response.data?.user ?? response.data;

     setProfile(updatedUser);
     setProfileForm({
       full_name: updatedUser.full_name || "",
       email: updatedUser.email || "",
     });

     if (typeof setUser === "function") {
       setUser(updatedUser);
     }

     localStorage.setItem("user", JSON.stringify(updatedUser));

     setEditingProfile(false);

     setMessage({
       type: "success",
       text: response.message || "Profile updated successfully.",
     });
   } catch (error) {
     console.error("Profile update error:", error);

     setMessage({
       type: "error",
       text:
         error.response?.data?.message ||
         error.message ||
         "Unable to update profile.",
     });
   } finally {
     setSavingProfile(false);
   }
 };

  useEffect(() => {
    fetchProfile();
  }, []);

  // ==========================================
  // PASSWORD INPUT HANDLER
  // ==========================================
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;

    setPasswords((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (message.text) {
      setMessage({ type: "", text: "" });
    }
  };

  // ==========================================
  // CHANGE PASSWORD
  // ==========================================
  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage({ type: "", text: "" });

    const { current_password, new_password, confirm_password } = passwords;

    if (!current_password || !new_password || !confirm_password) {
      setMessage({
        type: "error",
        text: "Please complete all password fields.",
      });
      return;
    }

    if (new_password.length < 8) {
      setMessage({
        type: "error",
        text: "New password must contain at least 8 characters.",
      });
      return;
    }

    if (new_password !== confirm_password) {
      setMessage({
        type: "error",
        text: "New password and confirmation do not match.",
      });
      return;
    }

    if (current_password === new_password) {
      setMessage({
        type: "error",
        text: "New password must be different from your current password.",
      });
      return;
    }

    try {
      setChangingPassword(true);

      const response = await authService.changePassword({
        current_password,
        new_password,
      });

      if (!response.success) {
        throw new Error(response.message || "Unable to change password.");
      }

      setPasswords({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });

      setMessage({
        type: "success",
        text: response.message || "Password changed successfully.",
      });
    } catch (error) {
      console.error("Password change error:", error);

      setMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          error.message ||
          "Unable to change password.",
      });
    } finally {
      setChangingPassword(false);
    }
  };

  // ==========================================
  // PASSWORD FIELD COMPONENT
  // ==========================================
  const renderPasswordField = (
    label,
    name,
    visible,
    setVisible,
    placeholder
  ) => (
    <div className={styles.formGroup}>
      <label htmlFor={name}>{label}</label>

      <div className={styles.passwordInput}>
        <input
          id={name}
          type={visible ? "text" : "password"}
          name={name}
          value={passwords[name]}
          onChange={handlePasswordChange}
          placeholder={placeholder}
          autoComplete="off"
          disabled={changingPassword}
          required
        />

        <button
          type="button"
          className={styles.visibilityButton}
          onClick={() => setVisible(!visible)}
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );

  return (
    <div className={styles.page}>
      {/* PAGE HEADER */}
      <div className={styles.pageHeader}>
        <div>
          <h1>Settings</h1>
          <p>Manage your personal information and account security.</p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={fetchProfile}
          disabled={loadingProfile}
        >
          <RefreshCw
            size={16}
            className={loadingProfile ? styles.spinning : ""}
          />
          Refresh
        </button>
      </div>

      {/* PROFILE SECTION */}
      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.sectionIcon}>
            <UserRound size={22} />
          </div>

          <div>
            <h2>User Profile</h2>
            <p>Your registered account information</p>
          </div>

          {canEditProfile ? (
            <button
              type="button"
              className={styles.editProfileButton}
              onClick={() => {
                if (editingProfile) {
                  setProfileForm({
                    full_name: profile.full_name || "",
                    email: profile.email || "",
                  });
                }

                setEditingProfile((previous) => !previous);
                setMessage({ type: "", text: "" });
              }}
            >
              {editingProfile ? "Cancel Editing" : "Edit Profile"}
            </button>
          ) : (
            <span className={styles.readOnlyBadge}>
              <ShieldCheck size={14} />
              Read Only
            </span>
          )}
        </div>

        {loadingProfile && !profile ? (
          <div className={styles.loading}>Loading profile information...</div>
        ) : profile ? (
          editingProfile ? (
            <form
              onSubmit={handleProfileSubmit}
              className={styles.passwordForm}
            >
              <div className={styles.formGroup}>
                <label htmlFor="full_name">Full Name</label>
                <input
                  id="full_name"
                  name="full_name"
                  value={profileForm.full_name}
                  onChange={handleProfileInputChange}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="email">Email Address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={profileForm.email}
                  onChange={handleProfileInputChange}
                  required
                />
              </div>

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={() => {
                    setProfileForm({
                      full_name: profile.full_name || "",
                      email: profile.email || "",
                    });
                    setEditingProfile(false);
                  }}
                  disabled={savingProfile}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.submitButton}
                  disabled={savingProfile}
                >
                  {savingProfile ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </form>
          ) : (
            <div className={styles.profileGrid}>
              <div className={styles.profileItem}>
                <span className={styles.fieldIcon}>
                  <UserRound size={17} />
                </span>
                <div>
                  <label>Full Name</label>
                  <p>{profile.full_name || "Not available"}</p>
                </div>
              </div>

              <div className={styles.profileItem}>
                <span className={styles.fieldIcon}>
                  <IdCard size={17} />
                </span>
                <div>
                  <label>Employee ID</label>
                  <p>{profile.employee_id || "Not available"}</p>
                </div>
              </div>

              <div className={styles.profileItem}>
                <span className={styles.fieldIcon}>
                  <Mail size={17} />
                </span>
                <div>
                  <label>Email Address</label>
                  <p>{profile.email || "Not available"}</p>
                </div>
              </div>

              <div className={styles.profileItem}>
                <span className={styles.fieldIcon}>
                  <ShieldCheck size={17} />
                </span>
                <div>
                  <label>System Role</label>
                  <p>{profile.role || "Not available"}</p>
                </div>
              </div>

              <div className={styles.profileItem}>
                <span className={styles.fieldIcon}>
                  <BadgeCheck size={17} />
                </span>
                <div>
                  <label>Account Status</label>
                  <p>
                    <span
                      className={
                        profile.status === "ACTIVE"
                          ? styles.activeStatus
                          : styles.inactiveStatus
                      }
                    >
                      {profile.status || "Unknown"}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          )
        ) : (
          <div className={styles.emptyState}>
            Unable to load your profile.
            <button type="button" onClick={fetchProfile}>
              Try Again
            </button>
          </div>
        )}
      </section>

      {/* PASSWORD SECTION */}
      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.sectionIcon}>
            <LockKeyhole size={22} />
          </div>

          <div>
            <h2>Change Password</h2>
            <p>Update your account password securely.</p>
          </div>
        </div>

        {message.text && (
          <div
            className={
              message.type === "success"
                ? styles.successMessage
                : styles.errorMessage
            }
          >
            {message.type === "success" ? (
              <CheckCircle size={18} />
            ) : (
              <AlertCircle size={18} />
            )}
            <span>{message.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.passwordForm}>
          {renderPasswordField(
            "Current Password",
            "current_password",
            showCurrent,
            setShowCurrent,
            "Enter your current password"
          )}

          {renderPasswordField(
            "New Password",
            "new_password",
            showNew,
            setShowNew,
            "Enter your new password"
          )}

          {renderPasswordField(
            "Confirm New Password",
            "confirm_password",
            showConfirm,
            setShowConfirm,
            "Confirm your new password"
          )}

          <div className={styles.passwordHint}>
            Password must contain at least 8 characters.
          </div>

          <div className={styles.formActions}>
            <button
              type="button"
              className={styles.cancelButton}
              disabled={changingPassword}
              onClick={() => {
                setPasswords({
                  current_password: "",
                  new_password: "",
                  confirm_password: "",
                });
                setMessage({ type: "", text: "" });
              }}
            >
              Clear
            </button>

            <button
              type="submit"
              className={styles.submitButton}
              disabled={changingPassword}
            >
              {changingPassword ? (
                <>
                  <RefreshCw size={16} className={styles.spinning} />
                  Updating...
                </>
              ) : (
                <>
                  <LockKeyhole size={16} />
                  Update Password
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default Settings;
