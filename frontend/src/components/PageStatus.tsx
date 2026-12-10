export default function PageStatus({ message }: { message: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <p role="status" className="text-center text-slate-600">
        {message}
      </p>
    </main>
  );
}
