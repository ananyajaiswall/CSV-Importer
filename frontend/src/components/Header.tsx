import { Sparkles } from 'lucide-react';

export function Header() {
  return (
    <header className="border-b border-gray-100 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold leading-tight text-gray-900">
              GrowEasy Importer
            </h1>
            <p className="text-xs text-gray-500">AI-powered CSV → CRM mapping</p>
          </div>
        </div>
        <span className="hidden rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 sm:inline">
          Smart column mapping
        </span>
      </div>
    </header>
  );
}
