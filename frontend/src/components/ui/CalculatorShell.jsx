// src/components/ui/CalculatorShell.jsx

/**
 * Common two-column shell every calculator uses:
 * left = inputs panel, right = results + chart.
 * Keeps every calculator visually consistent without duplicating layout code.
 */
export default function CalculatorShell({ title, description, inputs, results, chart, notes }) {
  return (
    <div className="animate-tickIn">
      <header className="mb-6">
        <h1 className="font-display text-3xl text-navy-900 font-semibold">{title}</h1>
        {description && <p className="text-navy-400 mt-1.5 max-w-2xl">{description}</p>}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
        <section className="bg-white rounded-xl2 border border-navy-50 shadow-card p-6 h-fit">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Your inputs</h2>
          {inputs}
        </section>

        <section className="flex flex-col gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">{results}</div>
          {chart && (
            <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-6">
              {chart}
            </div>
          )}
          {notes && (
            <div className="bg-navy-50 rounded-xl2 p-5 text-sm text-navy-600 leading-relaxed">
              {notes}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
