import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { EmptyState, PageHeader } from '../components/shared/PageParts';

export function PermissionDenied() {
  return (
    <div className="space-y-6">
      <PageHeader title="Permission denied" />
      <EmptyState
        title="You do not have access to this area"
        description="Your current role does not permit this action. Contact an administrator, or sign in with a role that has the required permissions."
        action={
          <Button variant="outline" asChild>
            <Link to="/overview">Back to Overview Dashboard</Link>
          </Button>
        }
      />
    </div>
  );
}
