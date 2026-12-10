/** Logo do Quality Lens: o Q que vira lupa. O arquivo fica em public/logo.svg. */
export function Logo({ size = 24 }: { size?: number }) {
  return <img className="logo" src={`${import.meta.env.BASE_URL}logo.svg`} width={size} height={size} alt="" aria-hidden />
}
