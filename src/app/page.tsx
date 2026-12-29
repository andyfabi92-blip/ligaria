import Generator from '@/components/Generator';

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-md px-4 pb-16 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <header className="mb-6 text-center">
        <h1 className="text-3xl font-extrabold tracking-tight">
          Ligar<span className="text-accent">IA</span>
        </h1>
        <p className="mt-1 text-sm text-ink/70">Sube la captura. Elige el tono. Copia y envía.</p>
      </header>
      <Generator />
    </main>
  );
}
