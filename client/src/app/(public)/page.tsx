export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <section className="mx-auto flex min-h-screen max-w-7xl flex-col items-center justify-center px-6 text-center">
        <p className="mb-4 rounded-full bg-teal-100 px-4 py-2 text-sm font-semibold text-teal-700">
          Your Health, Our Priority
        </p>

        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl">
          Welcome to <span className="text-teal-600">CuraNova</span>
        </h1>

        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
          Discover trusted healthcare professionals, book consultations, and
          manage your healthcare journey in one place.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <a
            href="/doctors"
            className="rounded-lg bg-teal-600 px-6 py-3 font-semibold text-white transition hover:bg-teal-700"
          >
            Find a Doctor
          </a>

          <a
            href="/about"
            className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Learn More
          </a>
        </div>
      </section>
    </main>
  );
}
