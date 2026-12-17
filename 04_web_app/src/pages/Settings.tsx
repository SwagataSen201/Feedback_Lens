import { useState } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Switch } from '../components/ui/switch';
import { PageHeader, SectionCard, EmptyState } from '../components/shared/PageParts';
import { ImportHistoryTable } from './UploadReviews';
import { useAuth, useData } from '../store/appStore';
import { THEMES, canManageUsers, canUpload } from '../constants';
import { formatDateTime } from '../utils/format';
import { RotateCcw, Save } from 'lucide-react';
import { useToast } from '../hooks/use-toast';

const TEAM = [
  { name: 'Demo Admin', email: 'admin@feedbacklens.demo', role: 'admin' },
  { name: 'Demo Analyst', email: 'analyst@feedbacklens.demo', role: 'analyst' },
  { name: 'Demo Viewer', email: 'viewer@feedbacklens.demo', role: 'viewer' },
];

export default function Settings() {
  const { user } = useAuth();
  const { state, resetDemoData } = useData();
  const { toast } = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const isViewer = user?.role === 'viewer';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Profile, team roles, reference data, import history and audit activity."
      />

      <Tabs defaultValue="profile">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          {!isViewer && <TabsTrigger value="team">Team & Roles</TabsTrigger>}
          <TabsTrigger value="reference">Reference Data</TabsTrigger>
          <TabsTrigger value="imports">Import History</TabsTrigger>
          {!isViewer && <TabsTrigger value="audit">Audit Activity</TabsTrigger>}
        </TabsList>

        <TabsContent value="profile" className="space-y-4">
          <SectionCard title="Profile settings">
            <div className="grid max-w-md gap-3">
              <label className="space-y-1">
                <span className="text-sm font-medium">Display name</span>
                <Input value={name} onChange={(e) => setName(e.target.value)} disabled={isViewer} />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium">Email</span>
                <Input value={user?.email ?? ''} disabled />
              </label>
              <div className="flex items-center gap-2">
                <span className="text-sm">Role</span>
                <Badge variant="secondary" className="capitalize">{user?.role}</Badge>
              </div>
              <Button
                className="w-fit"
                disabled={isViewer}
                onClick={() => toast({ title: 'Profile saved', description: 'Display name updated for this session.' })}
              >
                <Save className="mr-2 h-4 w-4" /> Save profile
              </Button>
            </div>
          </SectionCard>

          <SectionCard title="Demonstration data" description="Reset the app to its original synthetic demo dataset. Any reviews you imported through the wizard are replaced.">
            <Button variant="outline" onClick={() => { resetDemoData(); toast({ title: 'Demonstration data reset' }); }}>
              <RotateCcw className="mr-2 h-4 w-4" /> Reset demonstration data
            </Button>
          </SectionCard>
        </TabsContent>

        <TabsContent value="team" className="space-y-4">
          {!canManageUsers(user?.role) ? (
            <EmptyState
              title="Admin access required"
              description="Only administrators can manage team members and roles. You can view your own role on the Profile tab."
            />
          ) : (
            <SectionCard title="Team members" description="Demo team with the three product roles. Role enforcement is server-side in production; here it governs the UI and demo permissions.">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Name</th>
                    <th className="py-2 pr-3 font-medium">Email</th>
                    <th className="py-2 pr-3 font-medium">Role</th>
                  </tr>
                </thead>
                <tbody>
                  {TEAM.map((m) => (
                    <tr key={m.email} className="border-b last:border-b-0">
                      <td className="py-2 pr-3 font-medium">{m.name}</td>
                      <td className="py-2 pr-3 text-muted-foreground">{m.email}</td>
                      <td className="py-2 pr-3"><Badge variant="outline" className="capitalize">{m.role}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-xs text-muted-foreground">
                Role changes in the live product require Supabase Auth user management, which is
                not connected in this prototype build.
              </p>
            </SectionCard>
          )}
        </TabsContent>

        <TabsContent value="reference" className="space-y-4">
          <SectionCard title="Platforms" description="Reference data for the two analysed apps.">
            <div className="flex gap-2">
              <Badge variant="outline">Swiggy</Badge>
              <Badge variant="outline">Zomato</Badge>
            </div>
          </SectionCard>
          <SectionCard title="Complaint themes" description="The six fixed complaint categories used for classification and opportunities.">
            <ul className="divide-y">
              {THEMES.map((t) => (
                <li key={t.code} className="py-2 first:pt-0">
                  <p className="text-sm font-medium">{t.label}</p>
                  <p className="text-xs text-muted-foreground">{t.description}</p>
                </li>
              ))}
            </ul>
          </SectionCard>
        </TabsContent>

        <TabsContent value="imports">
          {state.batches.length === 0 ? (
            <EmptyState title="No import history" description="Imported batches and their reconciliation counts will appear here." />
          ) : (
            <SectionCard title="All import batches">
              <ImportHistoryTable batches={state.batches} readOnly />
            </SectionCard>
          )}
        </TabsContent>

        <TabsContent value="audit">
          {state.auditLogs.length === 0 ? (
            <EmptyState title="No audit activity" description="Classification changes, opportunity updates and imports are recorded here." />
          ) : (
            <SectionCard title="Audit activity" description="Newest first. Review text is never written to audit records.">
              <ul className="divide-y text-sm">
                {state.auditLogs.map((a) => (
                  <li key={a.id} className="py-2.5 first:pt-0">
                    <p>{a.summary}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.actorName} · {a.action} · {formatDateTime(a.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
