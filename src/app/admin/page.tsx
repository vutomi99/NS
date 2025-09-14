import Link from 'next/link'

export default function AdminPage() {
  return (
    <main style={{padding:24}}>
      <h1>RTM Admin Portal (Scaffold)</h1>
      <p>This is a scaffolded Admin view. Add real components and auth later.</p>
      <ul>
        <li><Link href="/admin/violations">Manage Violations</Link></li>
        <li><Link href="/admin/fraud">Fraud Flags</Link></li>
        <li><Link href="/admin/analytics">Analytics</Link></li>
      </ul>
    </main>
  )
}
