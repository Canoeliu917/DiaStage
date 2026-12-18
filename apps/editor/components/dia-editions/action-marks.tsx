// The red strand is the hinge, the projection line or the measuring tape.
const script = (
  <g>
    <path className="ink" d="M3 62Q41 59 56 81L110 53 117 82Q80 79 62 97L54 98Q42 86 8 91Z" />
    <path fill="white" d="M3 55Q34 53 55 71Q77 51 108 49L112 76Q78 75 57 93Q42 81 9 85Z" />
    <path fill="white" d="M11 79Q4 51 8 39Q35 36 55 61Q69 40 101 36L110 70Q78 67 57 90Q39 74 11 79Z" />
    <path className="hair" d="M6 43Q12 37 27 40M12 82Q39 78 52 88M14 49Q26 48 38 55M17 57Q26 56 33 60M18 67Q33 65 40 69M72 75Q86 70 102 73" />
    <path className="ink" d="M9 50 15 76Q36 72 55 87Q42 79 10 80ZM53 60Q58 64 57 88L52 73ZM62 88Q78 69 109 69L110 72Q84 70 62 88" />
    <g className="dia-script-set">
      <path fill="white" d="M33 58Q36 33 29 13Q60 20 94 8L89 55 58 72Z" />
      <path className="ink" d="M27 10Q43 17 94 6L92 14Q61 27 29 17ZM31 17 48 20Q48 43 35 44Q44 45 46 65L33 59Q37 30 31 17M90 13 76 18Q75 38 87 40L78 59 91 55Z" />
      <path className="hair" d="M29 9Q55 15 88 6M34 20 37 35M53 24 52 31M62 20 62 34M84 22 86 32" />
      <path className="ink" d="M50 42Q60 23 73 41Q62 44 50 42" />
      <path className="thread" d="M30 43Q35 45 41 43M83 40 93 38" />
    </g>
    <g className="dia-script-leaf">
      <path fill="white" d="M57 90Q56 62 62 45Q70 29 99 23Q95 38 106 61Q77 64 57 90Z" />
      <path className="ink" d="M57 89Q69 65 106 60L102 64Q82 64 57 89M62 45Q71 26 100 22Q77 30 62 45" />
      <path className="hair" d="M67 50Q78 39 91 37M66 58Q75 49 84 48M72 61 92 52" />
      <path className="thread" d="M57 90C62 53 86 56 96 29Q101 17 95 21C91 23 95 30 99 30" />
    </g>
    <path className="thread" d="M57 90C58 106 34 119 23 107C12 94 42 96 54 94L57 90" />
    <path className="red" d="M52 89 58 86 63 91 58 97 53 95Z" />
  </g>
)

const photo = (
  <g>
    <g className="dia-photo-print">
      <path fill="white" d="M18 90Q15 52 4 25Q31 25 89 8L104 76Q47 92 18 90Z" />
      <path className="ink" d="M5 27 4 23Q32 23 89 7L56 19ZM87 10Q103 53 106 77Q65 90 14 92L72 80 100 74Z" />
      <path d="M21 77Q18 54 12 32L82 16 94 62Q54 71 21 77" />
      <path className="ink" d="M15 34 82 15 80 21Q61 21 20 34L21 55 17 48Z" />
      <path className="hair" d="M4 22 13 69M19 78 79 66M12 84 37 82M18 58 26 45 74 35M88 11 98 36" />
    </g>
    <path className="ink dia-photo-floor" d="M29 91Q46 87 101 87L83 91 91 92Q50 91 29 91Z" />
    <g className="dia-photo-chair">
      <path fill="white" d="M28 34Q24 23 37 22Q63 16 72 22L69 34Q66 42 72 54L47 59Q45 35 36 33Z" />
      <path d="M34 30Q43 58 41 65M32 32Q54 24 71 27M62 27Q60 50 65 53M49 65 44 89M57 65 59 82M79 61 85 81M86 60 92 88M48 75Q65 76 88 72" />
      <path fill="white" d="M43 65Q36 56 48 55Q79 48 85 53Q92 56 87 62Z" />
      <path className="ink" d="M30 35Q23 23 38 21L71 20 59 24 35 26 42 41ZM40 60Q77 60 89 53L87 63 84 64 92 87 85 77 80 64 51 67 44 88 46 66Z" />
      <path className="hair" d="M40 37 44 52M69 30Q65 46 75 50M46 53 69 51M49 78 73 76M41 90 51 89M86 89 96 88" />
    </g>
    <path className="thread dia-photo-pull" d="M44 89Q30 89 18 90C5 92 12 111 32 109Q67 107 92 88" />
    <path className="red" d="M15 88Q19 83 23 89L20 95 14 94Z" />
  </g>
)

const manual = (
  <g>
    <path className="ink" d="M4 80Q52 82 115 75L110 84 83 83 98 85Q45 84 7 90Z" />
    <path fill="white" d="M5 81Q16 72 29 52L88 50Q103 70 114 76Q63 76 5 81Z" />
    <path className="hair" d="M7 76 26 52 64 50M41 79 104 74M36 56 29 65M86 55 98 70M53 61 64 60" />
    <g className="dia-stage-walls">
      <path d="M6 80Q9 50 5 14Q20 26 29 29Q53 30 88 25L110 9Q113 45 112 76M29 29 29 52M88 25 88 50" />
      <path className="ink" d="M6 67 3 10Q24 31 43 29L30 33 25 48 26 31 9 20ZM86 25Q96 22 112 6L114 66 108 16 92 26 88 40Z" />
      <path className="hair" d="M12 57 10 24 26 29M32 35 32 49M94 26 106 13M106 34 108 68" />
      <path d="M60 8 60 32" />
      <path className="ink" d="M38 47Q44 32 56 31L57 27 63 27 64 31Q77 34 82 46Q65 42 38 47Z" />
      <path d="M39 47Q59 52 81 46" />
      <path stroke="white" strokeWidth="2.8" d="M58 36 61 36" />
    </g>
    <path className="thread dia-tape" d="M31 100Q72 99 109 97" />
    <path className="hair dia-divisions" d="M40 99 39 91M47 99 46 95M54 99 54 94M62 99 61 90M69 98 69 94M77 98 76 94M84 98 84 89M92 98 91 94M99 98 99 93" />
    <path className="dia-tape-hook" strokeWidth="4" d="M53 100 58 100 57 87 54 87" />
    <path fill="white" d="M9 83Q10 70 24 69C37 68 44 82 38 100Q32 111 12 105Q3 100 9 83Z" />
    <path className="ink" d="M7 85Q2 111 24 107L46 104 36 102Q10 105 7 85M12 75Q32 56 40 85L33 76Z" />
    <path className="thread dia-tape-wheel" d="M35 94C24 108 8 94 14 82C21 68 40 79 34 91Q29 99 21 94C12 87 25 78 28 86Q30 90 23 90" />
  </g>
)

const documentPage = (
  <g>
    <path fill="white" d="M22 22 78 12 94 28 100 93 33 107Z" />
    <path d="M79 14 79 31 94 28M34 41 66 35M36 52 78 44M38 62 63 57M39 73 77 66" />
    <path className="ink" d="M19 23 24 19 31 80 35 105 87 96 29 110ZM78 29 80 14 83 26 94 27Z" />
    <path className="hair" d="M31 18 68 12M30 38 34 65M40 84 54 81M36 44 51 40" />
  </g>
)

const archive = (
  <g>
    <path fill="white" d="M16 94 8 29 45 21 54 31 99 25 98 86Z" />
    <path className="ink" d="M11 32 15 33 18 80 13 76ZM22 35 54 30 96 26 92 30Z" />
    <g className="dia-file-sheet">
      <path fill="white" d="M21 71 18 32 78 13 87 61Z" />
      <path d="M31 47 29 36 65 26 68 41M32 45 68 37" />
      <path className="hair" d="M23 33 72 17M38 36 51 32M74 22 76 35" />
    </g>
    <path fill="white" d="M16 95 24 50 111 38 99 89Z" />
    <path className="ink" d="M16 96 19 91 100 87 98 92ZM22 49 72 42 25 52 17 92Z" />
    <path className="thread" d="M28 46Q28 98 60 93T101 42M48 69 75 65" />
  </g>
)

export const actionMarks = {
  script,
  photo,
  manual,
  'archive-info': archive,
  dialogue: (
    <g>
      <path fill="white" d="M23 66C-5 48 14 19 52 19 93 19 85 61 50 65L27 82Z" />
      <path className="ink" d="M11 51Q7 15 59 19 16 23 11 51M20 65 27 65 27 80Z" />
      <path className="thread" d="M24 49C40 24 57 43 45 50 33 57 33 39 52 42Q77 46 81 79" />
      <g className="dia-reply">
        <path fill="white" d="M94 90Q53 94 52 71C51 45 110 42 110 67Q110 76 100 83L106 102Z" />
        <path className="ink" d="M53 69Q57 46 91 50 59 54 53 69M63 84 96 89 103 99 93 91Z" />
        <path className="thread" d="M63 66Q65 76 73 70T86 67Q92 75 98 63" />
      </g>
    </g>
  ),
  voice: (
    <g>
      <path fill="white" d="M43 33C44 9 75 6 76 32L75 55C75 78 44 78 43 54Z" />
      <path d="M31 51Q31 83 60 83 88 82 87 48M44 34 60 33M45 42 57 41M45 50 56 49" />
      <path className="ink" d="M44 26Q44 10 68 17L55 19ZM57 82 63 82 63 98 83 103 37 104 57 98ZM72 39Q74 62 59 70 77 67 76 46Z" />
      <path className="thread dia-sound" d="M7 41 13 41 18 30 23 51 29 18 33 42 42 42M76 42 85 42 90 25 94 53 101 36 106 42 114 42" />
    </g>
  ),
  roles: (
    <g>
      <path className="thread dia-tug" d="M43 44C32 38 28 53 42 54Q75 54 72 73C70 83 85 83 81 72" />
      <path fill="white" d="M7 47 23 46Q31 38 54 37C66 38 61 42 53 42L43 44Q48 56 40 53C41 60 34 58 32 54L24 57 8 62" />
      <path d="M20 45 24 59M74 69Q67 76 76 82 89 91 102 78L113 81M60 65Q66 72 78 73L90 69 98 71 111 67" />
      <path className="ink" d="M4 48 23 44 24 48ZM20 60 24 52 26 59ZM99 70 110 66 103 71 102 78 110 82 97 79Z" />
      <path className="thread" d="M39 54Q46 52 43 44M73 74Q73 68 81 72" />
    </g>
  ),
  terms: (
    <g>
      {documentPage}
      <path className="thread dia-bookmark" d="M63 20Q67 57 72 97L79 86 89 95 79 30" />
    </g>
  ),
  privacy: (
    <g>
      {documentPage}
      <path className="thread" d="M69 76C63 46 95 40 97 73" />
      <path fill="white" d="M59 75 103 67 109 98 64 105Z" />
      <path className="ink" d="M60 77 102 67 101 71 62 79ZM65 100 109 97 64 106Z" />
      <path className="red dia-key" d="M80 87C67 76 93 69 85 85L91 94 79 96Z" />
    </g>
  ),
  submit: (
    <g>
      {documentPage}
      <path className="thread dia-writing" pathLength="100" d="M43 91Q57 79 56 88T67 86Q73 81 79 84" />
      <g className="dia-pen">
        <path fill="white" d="M63 86 64 68 97 21 110 30 79 74Z" />
        <path className="ink" d="M63 86 68 76 73 80ZM104 28 110 30 79 75 75 73Z" />
        <path d="M64 68 79 74M94 27 105 34" />
      </g>
    </g>
  ),
  received: (
    <g>
      <path fill="white" d="M11 41 50 12 104 35 110 90 17 100Z" />
      <path fill="white" d="M26 57 25 26 90 20 90 62 61 75Z" />
      <path d="M11 41 60 74 104 35M18 99 50 68M71 66 108 90" />
      <path className="ink" d="M11 41 19 96 72 95 16 102ZM36 55 60 71 103 36 61 78Z" />
      <path className="thread dia-tick" pathLength="100" d="M41 44 54 55Q67 34 86 18" />
    </g>
  ),
}
