// Liveness-проба для Docker HEALTHCHECK і Dokploy. Єдиний route handler у
// застосунку — свідомий виняток із правила «без route handlers» (CLAUDE.md):
// він не звертається до бекенду й не віддає даних, лише підтверджує, що
// Next-сервер приймає запити.
export const dynamic = 'force-dynamic'

export function GET(): Response {
	return Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } })
}
