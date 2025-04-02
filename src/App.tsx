import { ClipboardList, LayoutGrid, ListPlus, SlidersHorizontal } from 'lucide-react'

export function App() {
  return (
    <div className="flex min-h-dvh flex-col bg-white text-slate-900">
      <header className="flex items-center gap-2 border-b border-slate-200 px-2 py-3 sm:px-5">
        <span className="rounded-lg bg-indigo-600 p-2 text-white">
          <ClipboardList size={20} aria-hidden="true" />
        </span>
        <span className="text-lg font-bold tracking-tight">FormCanvas</span>
      </header>

      <div className="grid flex-1 grid-cols-1 wrap-anywhere md:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_18rem]">
        <aside aria-label="Campos" className="border-b border-slate-200 p-5 md:border-r md:border-b-0">
          <h2 className="flex items-center gap-2 font-semibold">
            <LayoutGrid size={18} aria-hidden="true" /> Campos
          </h2>
          <p className="mt-2 text-sm text-slate-600">Nenhum campo disponível.</p>
        </aside>

        <main className="workspace bg-slate-100 p-4 sm:p-8 xl:p-12">
          <article className="mx-auto max-w-3xl rounded-xl border border-slate-200 border-t-4 border-t-indigo-600 bg-white p-5 shadow-sm sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight">
              Formulário sem título
            </h1>
            <div className="mt-6 flex min-h-64 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 p-4 text-center">
              <span className="mb-4 rounded-2xl bg-indigo-50 p-4 text-indigo-700">
                <ListPlus size={32} aria-hidden="true" />
              </span>
              <h2 className="font-semibold">Formulário vazio</h2>
              <p className="mt-1 text-sm text-slate-600">Os campos aparecerão aqui.</p>
            </div>
          </article>
        </main>

        <aside aria-label="Propriedades" className="border-t border-slate-200 p-5 md:col-span-2 xl:col-auto xl:border-t-0 xl:border-l">
          <h2 className="flex items-center gap-2 font-semibold">
            <SlidersHorizontal size={18} aria-hidden="true" /> Propriedades
          </h2>
          <p className="mt-2 text-sm text-slate-600">Nenhum campo selecionado.</p>
        </aside>
      </div>
    </div>
  )
}
