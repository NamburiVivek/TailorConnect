import { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  Lock,
  Mail,
  MapPin,
  Plus,
  Shield,
  Sliders,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import { Link } from 'react-router-dom';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { firebaseAuth } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import {
  createAddressApi,
  DEFAULT_NOTIFICATION_PREFS,
  deleteAddressApi,
  exportCustomerDataApi,
  fetchAddresses,
  getAddresses,
  getNotificationPrefs,
  requestCustomerDeletionApi,
  saveAddresses,
  saveNotificationPrefs,
  updateAddressApi,
  updateCustomerProfileApi,
  uploadImageApi,
} from '../../services/customerService';

export function CustomerSettingsPage() {
  const { user, updateCustomerProfile, isFirebaseMode } = useAuth();
  const [section, setSection] = useState('personal');
  const [savedNotice, setSavedNotice] = useState('');
  const [avatarUploading, setAvatarUploading] = useState(false);

  const [personal, setPersonal] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    dob: user?.dob || '',
    avatar: user?.avatar || '',
    avatarPublicId: user?.avatarPublicId || '',
  });

  const [addresses, setAddresses] = useState(() => (isFirebaseMode ? [] : getAddresses()));
  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: '',
    recipient: personal.name,
    phone: personal.phone,
    line1: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '',
  });

  useEffect(() => {
    if (!user) return;
    setPersonal((prev) => ({
      ...prev,
      name: user.name || prev.name,
      email: user.email || prev.email,
      phone: user.phone ?? prev.phone,
      dob: user.dob ?? prev.dob,
      avatar: user.avatar ?? prev.avatar,
    }));
  }, [user]);

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchAddresses()
      .then((list) => setAddresses(list))
      .catch(() => {});
  }, [isFirebaseMode]);

  const [prefs, setPrefs] = useState({
    fit: user?.stylePreferences?.fit || 'Regular Fit',
    units: user?.measurements?.unit || 'cm',
    styles: user?.stylePreferences?.styles || ['Formal'],
    fabrics: user?.stylePreferences?.fabrics || ['Cotton', 'Wool'],
  });

  const [twoFA, setTwoFA] = useState(false);
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwError, setPwError] = useState('');

  const LOGIN_ACTIVITY = isFirebaseMode && firebaseAuth?.currentUser
    ? [
        {
          device: 'Current Browser Session',
          time: firebaseAuth.currentUser.metadata?.lastSignInTime
            ? `Signed in ${new Date(firebaseAuth.currentUser.metadata.lastSignInTime).toLocaleString()}`
            : 'Active now',
          current: true,
        },
      ]
    : [
        {
          device: 'Current Browser Session',
          time: 'Active now',
          current: true,
        },
      ];

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!pwForm.current) {
      setPwError('Enter your current password.');
      return;
    }
    if (pwForm.next.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      setPwError('New passwords do not match.');
      return;
    }
    setPwError('');

    if (isFirebaseMode && firebaseAuth?.currentUser) {
      try {
        const cred = EmailAuthProvider.credential(
          firebaseAuth.currentUser.email,
          pwForm.current
        );
        await reauthenticateWithCredential(firebaseAuth.currentUser, cred);
        await updatePassword(firebaseAuth.currentUser, pwForm.next);
      } catch (err) {
        setPwError(err.message || 'Could not update password. Check your current password.');
        return;
      }
    }

    setPwForm({ current: '', next: '', confirm: '' });
    flashSaved('Account password updated.');
  };

  const flashSaved = (msg) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isFirebaseMode) {
      setAvatarUploading(true);
      try {
        const uploaded = await uploadImageApi(file, 'avatar');
        setPersonal((prev) => ({
          ...prev,
          avatar: uploaded.url,
          avatarPublicId: uploaded.publicId,
        }));
        await updateCustomerProfileApi({
          avatarUrl: uploaded.url,
          avatarPublicId: uploaded.publicId,
        });
        updateCustomerProfile({ avatar: uploaded.url, avatarPublicId: uploaded.publicId });
        flashSaved('Profile photo uploaded.');
      } catch (err) {
        flashSaved(err.message || 'Photo upload failed.');
      } finally {
        setAvatarUploading(false);
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setPersonal((prev) => ({ ...prev, avatar: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleSavePersonal = async (e) => {
    e.preventDefault();
    if (isFirebaseMode) {
      try {
        await updateCustomerProfileApi({
          name: personal.name,
          phone: personal.phone,
          dob: personal.dob,
          avatarUrl: personal.avatar || '',
          avatarPublicId: personal.avatarPublicId || '',
        });
      } catch (err) {
        flashSaved(err.message || 'Failed to save personal details.');
        return;
      }
    }
    updateCustomerProfile({
      name: personal.name,
      email: personal.email,
      phone: personal.phone,
      dob: personal.dob,
      avatar: personal.avatar,
    });
    flashSaved('Personal details saved.');
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (isFirebaseMode) {
      try {
        await createAddressApi({
          ...newAddr,
          recipient: newAddr.recipient || personal.name,
          phone: newAddr.phone || personal.phone,
        });
        const refreshed = await fetchAddresses();
        setAddresses(refreshed);
      } catch (err) {
        flashSaved(err.message || 'Failed to save address.');
        return;
      }
    } else {
      const next = [
        ...addresses,
        {
          ...newAddr,
          id: `addr-${Date.now()}`,
          isDefaultDelivery: addresses.length === 0,
          isDefaultBilling: addresses.length === 0,
        },
      ];
      setAddresses(saveAddresses(next));
    }
    setNewAddr({
      label: '',
      recipient: personal.name,
      phone: personal.phone,
      line1: '',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '',
    });
    setAddrModalOpen(false);
  };

  const handleSetDefaultDelivery = async (id) => {
    if (isFirebaseMode) {
      await updateAddressApi(id, { isDefaultDelivery: true, isDefaultBilling: true });
      setAddresses(await fetchAddresses());
      return;
    }
    setAddresses(saveAddresses(addresses.map((a) => ({ ...a, isDefaultDelivery: a.id === id }))));
  };

  const handleDeleteAddress = async (id) => {
    if (isFirebaseMode) {
      await deleteAddressApi(id);
      setAddresses(await fetchAddresses());
      return;
    }
    setAddresses(saveAddresses(addresses.filter((a) => a.id !== id)));
  };

  const handleSavePrefs = async () => {
    const nextPrefs = {
      ...(user?.stylePreferences || {}),
      fit: prefs.fit,
      styles: prefs.styles,
      fabrics: prefs.fabrics,
    };
    if (isFirebaseMode) {
      try {
        await updateCustomerProfileApi({ stylePreferences: nextPrefs });
      } catch (err) {
        flashSaved(err.message || 'Failed to save preferences.');
        return;
      }
    }
    updateCustomerProfile({
      stylePreferences: nextPrefs,
    });
    flashSaved('Tailoring preferences updated.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Customer Portal</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Profile Settings
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Manage personal details, delivery addresses, tailoring preferences, and account security.
          </p>
        </div>

        <Link to="/account/notifications">
          <Button variant="outline" size="sm">
            <Bell className="h-4 w-4 text-bronze" /> Notification Settings
          </Button>
        </Link>
      </div>

      {savedNotice ? (
        <div className="rounded-xl border border-[#9FD0B0] bg-status-completed px-4 py-2.5 text-xs font-semibold text-status-completed-text">
          {savedNotice}
        </div>
      ) : null}

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-sand bg-white p-2 shadow-sm">
        {[
          ['personal', 'Personal Info', User],
          ['addresses', 'Address Book', MapPin],
          ['tailoring', 'Tailoring Preferences', Sliders],
          ['security', 'Security & Privacy', Shield],
        ].map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSection(key)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              section === key
                ? 'bg-navy text-gold-light'
                : 'text-navy/75 hover:bg-cream-light hover:text-navy'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Personal Info */}
      {section === 'personal' ? (
        <Card>
          <h2 className="font-serif text-2xl font-semibold text-navy">Personal Information</h2>
          <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-sand/70 bg-cream-light/60 p-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-gold/50 bg-navy text-lg font-serif font-semibold text-gold-light">
              {personal.avatar ? (
                <img src={personal.avatar} alt={personal.name} className="h-full w-full object-cover" />
              ) : (
                personal.name.slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-navy">Profile Picture</p>
              <label className="inline-flex cursor-pointer items-center rounded-xl border border-sand bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:border-bronze">
                {avatarUploading ? 'Uploading...' : 'Upload Photo'}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarChange} disabled={avatarUploading} className="hidden" />
              </label>
            </div>
          </div>
          <form onSubmit={handleSavePersonal} className="mt-5 grid gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              value={personal.name}
              onChange={(e) => setPersonal({ ...personal, name: e.target.value })}
            />
            <Input
              label="Email Address"
              type="email"
              value={personal.email}
              onChange={(e) => setPersonal({ ...personal, email: e.target.value })}
            />
            <Input
              label="Phone (Optional)"
              value={personal.phone}
              onChange={(e) => setPersonal({ ...personal, phone: e.target.value })}
            />
            <Input
              label="Date of Birth (Optional)"
              type="date"
              value={personal.dob}
              onChange={(e) => setPersonal({ ...personal, dob: e.target.value })}
            />
            <div className="sm:col-span-2 flex justify-end pt-2">
              <Button type="submit" variant="primary" size="sm">
                <Check className="h-4 w-4" /> Save Changes
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* Address Book */}
      {section === 'addresses' ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button variant="primary" size="sm" onClick={() => setAddrModalOpen(true)}>
              <Plus className="h-4 w-4" /> Add New Address
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {addresses.map((addr) => (
              <Card key={addr.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-xl font-semibold text-navy">{addr.label}</span>
                    {addr.isDefaultDelivery ? (
                      <span className="rounded-full bg-status-completed px-2.5 py-0.5 text-[11px] font-semibold text-status-completed-text">
                        Default Delivery
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-xs font-semibold text-navy">{addr.recipient}</p>
                  <p className="mt-0.5 text-xs text-navy/70">{addr.line1}</p>
                  <p className="text-xs text-navy/70">
                    {addr.city}, {addr.state} — {addr.pincode}
                  </p>
                  <p className="mt-1 text-xs text-bronze">{addr.phone}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-sand/60 pt-3">
                  {!addr.isDefaultDelivery ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSetDefaultDelivery(addr.id)}
                    >
                      Set Default
                    </Button>
                  ) : (
                    <span className="text-[11px] text-navy/55">Primary billing &amp; delivery</span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="rounded-lg p-1.5 text-navy/50 hover:bg-cream-card hover:text-status-cancelled-text"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {/* Tailoring Preferences */}
      {section === 'tailoring' ? (
        <Card className="space-y-5">
          <h2 className="font-serif text-2xl font-semibold text-navy">Tailoring Preferences</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold text-navy/80">Default Fit</p>
              <div className="flex flex-wrap gap-2">
                {['Slim Fit', 'Regular Fit', 'Relaxed Fit'].map((fit) => (
                  <button
                    key={fit}
                    type="button"
                    onClick={() => setPrefs({ ...prefs, fit })}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                      prefs.fit === fit
                        ? 'border-navy bg-navy text-gold-light'
                        : 'border-sand bg-cream-light text-navy'
                    }`}
                  >
                    {fit}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-navy/80">Preferred Measurement Unit</p>
              <div className="inline-flex rounded-xl border border-sand bg-cream-light p-1">
                {['cm', 'in'].map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setPrefs({ ...prefs, units: u })}
                    className={`rounded-lg px-4 py-1.5 text-xs font-semibold uppercase ${
                      prefs.units === u ? 'bg-navy text-gold-light' : 'text-navy/70'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand/60 pt-4">
            <Link to="/account/measurements" className="text-xs font-semibold text-bronze underline">
              Update Body Measurements →
            </Link>
            <Button variant="primary" size="sm" onClick={handleSavePrefs}>
              Save Preferences
            </Button>
          </div>
        </Card>
      ) : null}

      {/* Security & Privacy */}
      {section === 'security' ? (
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="space-y-4">
            <div className="flex items-center gap-2 text-bronze">
              <Lock className="h-4 w-4" />
              <h2 className="font-serif text-2xl font-semibold text-navy">Account Security</h2>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-sand/70 bg-cream-light/70 p-3.5 text-xs">
              <div>
                <p className="font-semibold text-navy">Email Verification</p>
                <p className="text-navy/60">{personal.email}</p>
              </div>
              <span className="rounded-full bg-status-completed px-2.5 py-0.5 font-semibold text-status-completed-text">
                Verified
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-sand/70 bg-cream-light/70 p-3.5 text-xs">
              <div>
                <p className="font-semibold text-navy">Two-Factor Authentication (Optional)</p>
                <p className="text-navy/60">Extra verification on sign-in</p>
              </div>
              <button
                type="button"
                onClick={() => setTwoFA((v) => !v)}
                className={`rounded-full px-3 py-1 font-semibold ${
                  twoFA
                    ? 'bg-navy text-gold-light'
                    : 'border border-sand bg-white text-navy/70'
                }`}
              >
                {twoFA ? 'Enabled' : 'Enable'}
              </button>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-3 border-t border-sand/60 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-bronze">
                Change Password
              </p>
              {pwError ? (
                <p className="rounded-xl bg-status-cancelled px-3 py-2 text-xs text-status-cancelled-text">
                  {pwError}
                </p>
              ) : null}
              <Input
                label="Current Password"
                type="password"
                value={pwForm.current}
                onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })}
                placeholder="••••••••"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="New Password"
                  type="password"
                  value={pwForm.next}
                  onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })}
                  placeholder="Min 6 chars"
                />
                <Input
                  label="Confirm New Password"
                  type="password"
                  value={pwForm.confirm}
                  onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
                  placeholder="Repeat password"
                />
              </div>
              <Button type="submit" variant="primary" size="sm">
                Update Password
              </Button>
            </form>
          </Card>

          <div className="space-y-6">
            <Card className="space-y-3">
              <h2 className="font-serif text-2xl font-semibold text-navy">Recent Login Activity</h2>
              <div className="divide-y divide-sand/60 text-xs">
                {LOGIN_ACTIVITY.map((item) => (
                  <div key={item.device} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-semibold text-navy">{item.device}</p>
                      <p className="text-navy/60">{item.time}</p>
                    </div>
                    {item.current ? (
                      <span className="rounded-full bg-status-completed px-2.5 py-0.5 text-[10px] font-semibold text-status-completed-text">
                        Current
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            </Card>

            <Card className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-navy">Privacy &amp; Data</h2>
              <p className="text-xs leading-relaxed text-navy/70">
                Export your measurement history, order receipts, and saved designs, or submit an
                account deletion request.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    if (isFirebaseMode) {
                      const exported = await exportCustomerDataApi();
                      const blob = new Blob([JSON.stringify(exported, null, 2)], {
                        type: 'application/json',
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'shape-my-account-data.json';
                      a.click();
                      URL.revokeObjectURL(url);
                    }
                    flashSaved('Data export prepared for download.');
                  }}
                >
                  Download My Data
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    if (isFirebaseMode) {
                      await requestCustomerDeletionApi();
                      flashSaved('Account deletion request submitted.');
                    } else {
                      flashSaved('Deletion request workflow available after Firebase Auth.');
                    }
                  }}
                >
                  Request Account Deletion
                </Button>
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      {/* Add Address Modal */}
      {addrModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">Add Delivery Address</h3>
              <button
                type="button"
                onClick={() => setAddrModalOpen(false)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddAddress} className="mt-4 space-y-3.5">
              <Input
                label="Address Label"
                placeholder="Home / Studio / Work"
                value={newAddr.label}
                onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                required
              />
              <Input
                label="Street Address"
                placeholder="House no., street, landmark"
                value={newAddr.line1}
                onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })}
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="City"
                  value={newAddr.city}
                  onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                  required
                />
                <Input
                  label="PIN Code"
                  value={newAddr.pincode}
                  onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setAddrModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Address
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function CustomerNotificationsPage() {
  const { user, isFirebaseMode, updateCustomerProfile } = useAuth();
  const [prefs, setPrefs] = useState(() =>
    isFirebaseMode && user?.notificationPrefs ? user.notificationPrefs : getNotificationPrefs()
  );
  const [statusMsg, setStatusMsg] = useState('');

  const handleSave = async () => {
    if (isFirebaseMode) {
      try {
        await updateCustomerProfileApi({ notificationPrefs: prefs });
        updateCustomerProfile({ notificationPrefs: prefs });
      } catch (err) {
        setStatusMsg(err.message || 'Could not save preferences.');
        return;
      }
    } else {
      saveNotificationPrefs(prefs);
    }
    setStatusMsg('Notification preferences saved.');
    setTimeout(() => setStatusMsg(''), 2500);
  };

  const handleReset = async () => {
    if (isFirebaseMode) {
      await updateCustomerProfileApi({ notificationPrefs: DEFAULT_NOTIFICATION_PREFS });
      updateCustomerProfile({ notificationPrefs: DEFAULT_NOTIFICATION_PREFS });
      setPrefs(DEFAULT_NOTIFICATION_PREFS);
    } else {
      setPrefs(saveNotificationPrefs(DEFAULT_NOTIFICATION_PREFS));
    }
    setStatusMsg('Preferences reset to defaults.');
    setTimeout(() => setStatusMsg(''), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Customer Portal</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Notification Settings
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Choose what updates you receive and configure your quiet hours.
          </p>
        </div>
        <Link to="/account/settings">
          <Button variant="outline" size="sm">
            Profile Settings
          </Button>
        </Link>
      </div>

      {statusMsg ? (
        <div className="rounded-xl border border-[#9FD0B0] bg-status-completed px-4 py-2.5 text-xs font-semibold text-status-completed-text">
          {statusMsg}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-4 lg:col-span-7">
          <h2 className="font-serif text-2xl font-semibold text-navy">Alert Categories</h2>
          <div className="space-y-2.5">
            {[
              ['orderUpdates', 'Order Status Updates', 'Cutting, stitching, finishing & ready-for-pickup milestones'],
              ['appointmentReminders', 'Appointment Reminders', 'Confirmations and 24-hour studio fitting reminders'],
              ['paymentConfirmations', 'Payment Confirmations', 'Receipts, invoices, and balance reminders'],
              ['tailoringTips', 'Tailoring Recommendations', 'Seasonal fabric & fit suggestions based on your profile'],
              ['offersAndLaunches', 'Offers & New Collections', 'Seasonal lookbook previews and studio events'],
            ].map(([key, title, desc]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-sand/70 bg-cream-light/50 p-3.5"
              >
                <div>
                  <p className="text-xs font-semibold text-navy">{title}</p>
                  <p className="text-[11px] text-navy/60">{desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })}
                  className="h-4 w-4 accent-navy"
                />
              </label>
            ))}

            <div className="flex items-center justify-between gap-4 rounded-xl border border-sand bg-cream-card/70 p-3.5">
              <div>
                <p className="text-xs font-semibold text-navy">Security &amp; Account Alerts</p>
                <p className="text-[11px] text-navy/60">Always enabled for password &amp; login safety</p>
              </div>
              <span className="rounded-full bg-status-completed px-2.5 py-0.5 text-[10px] font-semibold text-status-completed-text">
                Always On
              </span>
            </div>
          </div>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card className="space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-navy">Delivery Channels</h2>
            <div className="space-y-2.5 text-xs">
              {[
                ['email', 'Email Notifications', Mail],
                ['browserPush', 'Browser Push Alerts', Bell],
                ['mobilePush', 'Mobile Push Alerts', Bell],
              ].map(([key, label, Icon]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-sand/70 bg-cream-light/50 p-3"
                >
                  <span className="inline-flex items-center gap-2 font-semibold text-navy">
                    <Icon className="h-4 w-4 text-bronze" /> {label}
                  </span>
                  <input
                    type="checkbox"
                    checked={prefs.channels[key]}
                    onChange={(e) =>
                      setPrefs({
                        ...prefs,
                        channels: { ...prefs.channels, [key]: e.target.checked },
                      })
                    }
                    className="h-4 w-4 accent-navy"
                  />
                </label>
              ))}
            </div>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold text-navy">Do Not Disturb</h2>
              <input
                type="checkbox"
                checked={prefs.dndEnabled}
                onChange={(e) => setPrefs({ ...prefs, dndEnabled: e.target.checked })}
                className="h-4 w-4 accent-navy"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start Time"
                type="time"
                value={prefs.dndStart}
                onChange={(e) => setPrefs({ ...prefs, dndStart: e.target.value })}
                disabled={!prefs.dndEnabled}
              />
              <Input
                label="End Time"
                type="time"
                value={prefs.dndEnd}
                onChange={(e) => setPrefs({ ...prefs, dndEnd: e.target.value })}
                disabled={!prefs.dndEnabled}
              />
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-serif text-2xl font-semibold text-navy">Notification Preview</h2>
            <div className="rounded-xl border border-sand bg-cream-light p-3 text-xs">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-bronze">
                Email Preview
              </span>
              <p className="mt-1 font-semibold text-navy">
                SHAPE Studio • Order #TS2026 Moved to Stitching
              </p>
              <p className="mt-0.5 text-navy/70">
                Your Savile Midnight Custom Suit has entered stitching and is on track for trial fitting.
              </p>
            </div>
            <div className="rounded-xl border border-gold/30 bg-navy p-3 text-xs text-white">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-gold-light">
                Browser / Mobile Push Preview
              </span>
              <p className="mt-1 font-semibold">SHAPE Atelier: Trial Fitting Tomorrow at 11:30 AM</p>
            </div>
          </Card>
        </div>
      </div>

      <div className="flex justify-end gap-2.5">
        <Button variant="outline" size="sm" onClick={handleReset}>
          Reset Preferences
        </Button>
        <Button variant="primary" size="sm" onClick={handleSave}>
          <Check className="h-4 w-4" /> Save Changes
        </Button>
      </div>
    </div>
  );
}
