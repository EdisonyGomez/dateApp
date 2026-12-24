import { pageTexts } from '@/components/texts';
import { Button } from '@/components/ui/button';
import { useTexts } from '@/hooks/useLanguage';

export default function NotFoundPage() {
  const t = useTexts(pageTexts);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-blue-50 p-6 text-center">
      <div className="space-y-6 max-w-md">
        <div className="space-y-3">
          <h1 className="text-8xl font-bold text-blue-600">404</h1>
          <h2 className="text-2xl font-semibold text-gray-800">{t.notFound}</h2>
          <p className="text-muted-foreground">{t.notFoundHint}</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild>
            <a href="/">{t.home}</a>
          </Button>
          <Button variant="outline" onClick={() => window.history.back()}>
            {t.back}
          </Button>
        </div>
      </div>
    </div>
  );
}
