import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Moon, Sun, Bell, Shield, Globe, LogOut, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export function SettingsPage() {
  const { theme, setTheme, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();

  const handleDeleteAccount = async () => {
    if (!confirm('This will permanently delete your account and all data. This cannot be undone. Continue?')) return;
    // Delete all user data
    if (user) {
      await Promise.all([
        supabase.from('tasks').delete().eq('user_id', user.id),
        supabase.from('workflows').delete().eq('user_id', user.id),
        supabase.from('chat_history').delete().eq('user_id', user.id),
        supabase.from('productivity_logs').delete().eq('user_id', user.id),
        supabase.from('profiles').delete().eq('id', user.id),
      ]);
    }
    await signOut();
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      {/* Appearance */}
      <Card>
        <CardHeader title="Appearance" subtitle="Customize how FlowPilot looks" />
        <div className="p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-brand-500">
                {theme === 'light' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </div>
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Theme</p>
                <p className="text-sm text-gray-500 dark:text-slate-400">Switch between light and dark mode</p>
              </div>
            </div>
            <div className="flex rounded-xl bg-gray-100 p-1 dark:bg-slate-900/50">
              <button
                onClick={() => setTheme('light')}
                className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${theme === 'light' ? 'bg-white text-brand-600 shadow-sm dark:bg-slate-700' : 'text-gray-500 dark:text-slate-400'}`}
              >
                Light
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${theme === 'dark' ? 'bg-slate-700 text-brand-400 shadow-sm' : 'text-gray-500 dark:text-slate-400'}`}
              >
                Dark
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* Preferences (visual) */}
      <Card>
        <CardHeader title="Preferences" subtitle="Notification and display settings" />
        <div className="divide-y divide-gray-100 dark:divide-slate-700/50">
          <SettingToggle icon={Bell} label="Email notifications" desc="Get notified about deadlines and updates" defaultOn />
          <SettingToggle icon={Globe} label="Public profile" desc="Allow others to see your profile" />
          <SettingToggle icon={Shield} label="Two-factor authentication" desc="Add an extra layer of security" />
        </div>
      </Card>

      {/* Account */}
      <Card>
        <CardHeader title="Account" subtitle="Manage your account" />
        <div className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">Sign out</p>
              <p className="text-sm text-gray-500 dark:text-slate-400">Log out of your account on this device</p>
            </div>
            <Button variant="outline" onClick={signOut}><LogOut className="h-4 w-4" />Sign Out</Button>
          </div>
          <div className="flex items-center justify-between border-t border-gray-100 pt-3 dark:border-slate-700/50">
            <div>
              <p className="font-medium text-error-600 dark:text-error-400">Delete account</p>
              <p className="text-sm text-gray-500 dark:text-slate-400">Permanently delete your account and all data</p>
            </div>
            <Button variant="danger" onClick={handleDeleteAccount}><Trash2 className="h-4 w-4" />Delete</Button>
          </div>
        </div>
      </Card>

      <p className="text-center text-xs text-gray-400 dark:text-slate-500">FlowPilot AI · Enterprise Edition · v1.0.0</p>
    </div>
  );
}

function SettingToggle({ icon: Icon, label, desc, defaultOn }: { icon: typeof Bell; label: string; desc: string; defaultOn?: boolean }) {
  return (
    <div className="flex items-center justify-between px-5 py-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-slate-300">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="font-medium text-gray-900 dark:text-white">{label}</p>
          <p className="text-sm text-gray-500 dark:text-slate-400">{desc}</p>
        </div>
      </div>
      <Toggle defaultOn={defaultOn} />
    </div>
  );
}

function Toggle({ defaultOn }: { defaultOn?: boolean }) {
  return (
    <label className="relative inline-flex cursor-pointer items-center">
      <input type="checkbox" defaultChecked={defaultOn} className="peer sr-only" />
      <div className="h-6 w-11 rounded-full bg-gray-200 transition-colors peer-checked:bg-brand-500 dark:bg-slate-600" />
      <div className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
    </label>
  );
}
