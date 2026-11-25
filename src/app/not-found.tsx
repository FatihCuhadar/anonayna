import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card">
      <h1>Sayfa bulunamadı</h1>
      <Link className="btn" href="/">Ana sayfa</Link>
    </div>
  );
}
