export function TurnArrow({ forward = false, page = false }: { forward?: boolean; page?: boolean }) {
  return <svg aria-hidden="true" className="dia-turn" viewBox="0 0 32 28" width="28" height="24" fill="currentColor">
    <g transform={forward ? 'translate(32 0) scale(-1 1)' : undefined}>
      {page ? <>
        <path d="M14 4.8Q10.7 9 6.5 12.8C13 12.1 24 13.3 30 13.1L28.4 14.6Q17 14.1 6.3 15L14 22.2C9 19.4 7 16.7 2.4 14.9Q1.5 13.8 3 12.8C6.2 11 11 6.4 14 4.8Z"/>
        <path d="M8 16Q22 14.4 26 15.7L18 15.5ZM3 12 10 6 7 9.6Z"/>
      </> : <>
        <path d="M4.4 4.1Q6 4.7 5.9 9.4C12 -1.5 25.3 1 26.9 10.2C28.1 16.9 20 20.3 11.7 26.5C16.9 20.2 25.9 15.7 24.4 10.5C22.8 3.4 12.4 1.8 7.4 11.2L14.5 10.8Q13.2 12.8 5 13.6C3.4 13.7 3.5 11.6 4.4 4.1Z"/>
        <path d="M10 4.6Q16.1 -1.2 22.8 3.5Q16 .1 10 4.6ZM26.8 14Q26 18 18 23L23 18.5Z"/>
      </>}
    </g>
  </svg>
}
