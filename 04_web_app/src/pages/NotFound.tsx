import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center">
      <p className="text-5xl font-semibold text-teal-700">404</p>
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        The page you are looking for does not exist. It may have been moved, or the link is out of date.
      </p>
      <Button asChild>
        <Link to="/overview">Go to Overview Dashboard</Link>
      </Button>
    </div>
  );
}
