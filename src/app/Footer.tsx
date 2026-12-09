const REPO = 'https://github.com/azevedothamirest/quality-lens'

export function Footer() {
  return (
    <footer className="mono no-print">
      <span>Quality Lens · seus dados ficam no seu navegador · <a href={`${REPO}/blob/main/LICENSE`} target="_blank" rel="noreferrer">licença MIT</a></span>
      <a href="https://instagram.com/qa.thami" target="_blank" rel="noreferrer">por @qa.thami</a>
    </footer>
  )
}
