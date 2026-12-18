import { actionMarks } from './action-marks'
import './gestures.css'

// The same engraving plays once more when the selected search category opens.
const marks = {
  ...actionMarks,
  chair: (
    <g>
      <path d="M14 53 7 54 19 82Q38 80 55 91L64 90Q79 81 103 79L112 46 104 48M17 56 12 43Q35 44 55 70M66 72Q75 49 107 39L100 65" />
      <path d="M59 84Q54 53 34 20L52 29Q60 51 59 84 62 48 71 31L92 17 74 53M57 78Q46 49 20 36L25 54M61 78Q72 42 99 30L95 46" />
      <path className="hair" d="M11 51Q38 51 54 76M15 59Q38 58 53 78M37 70Q49 74 56 82M23 34 32 36Q49 50 56 67M34 34 31 26 45 43M44 31 50 36M46 38 53 44M67 34 62 53M75 33L83 27M71 43 81 36M78 58Q91 47 100 46M66 76Q85 54 104 53M68 79Q79 67 91 65M38 76 50 80M68 83 86 75" />
      <path className="ink" d="M8 54Q43 59 57 84 37 66 12 62L17 72ZM58 84Q50 40 33 19L43 36Q56 49 58 84M60 80 61 55 69 30 66 43ZM64 85Q82 61 108 56L104 63Q85 62 64 85M11 66 20 79Q45 79 57 89L65 88 87 80 64 92 55 92Q42 83 18 83Z" />
      <g className="dia-book-turn">
        <path className="dia-book-leaf" fill="white" d="M59 84Q60 64 60 50Q80 38 106 39Q104 49 97 63Q77 64 59 84Z" />
        <path className="hair dia-book-type" d="M65 56Q79 46 96 46M65 63Q76 53 89 53M65 69Q77 60 93 59" />
        <path className="thread dia-book-cord" d="M34 77C58 99 93 72 101 43q2 -5 5 -4" />
      </g>
      <path className="thread" d="M26 91C8 91 4 80 13 75Q19 72 30 76C46 82 46 105 59 105C73 105 77 78 91 73Q111 64 112 75C113 83 104 89 94 89" />
      <path fill="white" d="M19 100 19 86C11 78 13 70 17 70L23 75C18 69 21 66 24 69L29 73C26 67 30 66 33 70L37 77Q36 82 30 83L34 95M99 96 100 85C108 78 108 66 104 66L99 72Q103 62 98 65L93 71C96 65 91 64 88 69L85 75Q86 80 92 81L86 93" />
      <path className="thread" d="M19 95Q23 88 32 89M31 74 36 79M86 77 92 71M89 86Q96 86 100 92" />
    </g>
  ),
  camera: (
    <g>
      <path d="M24 45 71 38 75 68 29 74 23 68ZM25 45 31 50 74 45M31 51 34 72M74 49 83 48 101 35 105 61 84 56 75 57M84 48 86 56" />
      <path d="M29 44C9 26 43 8 50 30 55 48 24 52 24 32 24 22 35 17 44 22M55 38C43 32 51 7 68 12 91 18 76 48 57 39" />
      <path className="hair" d="M29 28Q31 21 42 23M53 21Q62 4 77 21M16 60 11 55 10 67 22 65 23 58ZM40 54 60 51 61 62 42 65ZM88 48 98 42M87 54 100 55M44 78 62 76M54 79 37 103M58 80 60 105" />
      <g className="dia-reel-feed">
        <path className="hair" d="M37 29A3 3 0 1 0 39 35 3 3 0 1 0 37 29M39 29 41 21M35 33 28 39M41 33 47 37" />
        <path className="ink dia-reel-weight" d="M39 29 39 21 43 22Z" />
      </g>
      <g className="dia-reel-take">
        <path className="hair" d="M61 22A4 4 0 1 0 67 26 4 4 0 0 0 61 22M63 22 64 15M60 27 54 33M67 27 74 31" />
        <path className="ink dia-reel-weight" d="M60 27 56 35 53 32Z" />
      </g>
      <path className="thread" d="M16 61C5 38 8 19 27 17L62 9C86 3 90 31 74 38C65 43 97 69 66 75L55 76" />
      <path className="ink" d="M22 43 33 51 35 73 25 68ZM35 69 72 64 74 69 31 75ZM71 37 78 61 72 67ZM34 53 48 50 35 56 46 53 36 59 44 56 36 61ZM100 35Q98 47 103 61C110 60 105 33 100 35M27 39Q43 50 50 29 50 47 29 45ZM51 29Q61 47 80 24 76 47 54 39ZM47 71 62 69 61 77 50 78Z" />
      <path className="thread" d="M38 32C24 39 17 24 27 17M64 24C77 23 76 7 62 9M51 76 32 105 27 106M55 76 58 106 64 105M58 76 84 101 90 101M49 76Q55 80 63 74" />
      <path className="dia-reel-transport" d="M38 32C24 39 17 24 27 17L62 9C76 7 77 23 64 24" />
    </g>
  ),
  idea: (
    <g>
      <path d="M43 66C27 76 8 64 13 50Q3 36 25 31C24 20 39 12 48 19 65 2 91 11 93 28 113 29 114 51 102 55 105 66 83 73 74 64" />
      <path d="M30 51Q12 37 36 29C20 41 42 51 52 33S40 14 36 26M60 20C80 9 94 34 80 40 65 48 58 32 70 27M92 42Q102 37 101 49T81 58M24 54C21 68 47 63 46 53S31 51 35 55" />
      <path className="hair" d="M12 55Q9 69 27 70M18 32Q21 24 35 22M32 17Q49 5 54 23 57 29 48 42M54 13Q81 1 93 23M68 37Q75 44 79 34T59 30C51 40 62 41 59 47M74 50C81 62 100 64 105 51M86 26Q88 35 82 39M19 44Q16 57 26 56M35 36Q45 45 46 29M90 29Q100 31 103 39" />
      <path className="ink" d="M26 30Q12 37 28 51 18 39 37 28ZM51 18Q41 8 27 25 39 15 50 22ZM57 17Q82 1 93 29 79 6 54 23ZM91 32Q115 33 101 56 117 46 107 32 101 27 91 32ZM34 43Q43 51 54 32 45 45 31 39ZM78 54Q83 63 97 57L89 62Q80 60 78 54" />
      <g className="dia-tree-ladder">
        <path className="ink" d="M39 109 44 106 54 65 47 106 59 108Z" />
        <path className="thread" d="M57 65C58 79 82 101 91 81Q94 73 86 68" />
        <path d="M45 107 55 66 69 64 77 106M52 75 70 73M50 84 72 82M47 94 74 92M45 103 76 101" />
        <path className="thread" d="M57 65 54 44Q65 37 76 45L71 50 76 54Q61 48 56 54M53 65Q58 69 61 65M86 68Q80 65 83 61" />
        <path className="red" d="M55 44Q61 39 76 45L67 45 56 48Z" />
      </g>
      <path className="thread dia-tree-branch" d="M83 61C100 58 106 39 93 38Q87 37 83 28Q78 17 69 21C58 26 43 12 36 27" />
      <path className="red dia-tree-fruit" d="M93 38C99 35 103 45 96 51Q89 55 86 47C83 41 88 36 93 38ZM89 40Q85 43 89 47Q88 43 91 40Z" />
      <path className="red dia-tree-fruit" d="M69 21C77 18 79 30 72 35C64 39 57 22 66 21ZM65 23Q61 27 66 31Q64 27 67 23Z" />
      <path className="red dia-tree-fruit" d="M36 27C46 25 45 40 36 42C26 41 25 26 36 27ZM33 29Q28 32 32 37Q31 32 35 29Z" />
    </g>
  ),
  curtain: (
    <g>
      <path d="M15 20 106 16" />
      <path className="hair" d="M14 16 98 13M18 25 99 22" />
      <path className="ink" d="M19 18 99 16 102 22 67 20 60 23 55 21 18 24Z" />
      <g className="dia-run-cloth">
        <path d="M20 21Q20 53 9 85 19 81 25 85T37 84L46 87Q60 44 60 19M62 19Q63 58 77 85L85 82 93 85 99 82 112 83Q97 61 99 19" />
        <path d="M29 22Q28 56 17 80M38 24Q34 68 27 82M52 22Q51 58 39 83M69 21Q71 60 80 80M83 21Q81 60 96 81M96 37 104 74" />
        <path className="hair" d="M36 22 31 47M41 29Q38 57 27 77M50 30Q47 63 36 77M56 38 51 73M65 24 73 69M74 24Q78 61 88 80M78 21Q78 53 85 65M89 23Q89 56 102 80M94 28 101 68M12 77 26 79M84 78 103 77" />
        <g className="dia-run-cord"><path className="thread" d="M25 85Q29 74 40 86C51 100 69 95 77 84Q84 74 90 85" /></g>
        <path className="ink" d="M25 24Q23 56 12 82L21 78Q29 47 25 24M46 19Q43 56 28 84L36 84 46 36 40 63ZM62 19 53 63 46 84Q54 76 62 19M68 21Q68 55 76 80L83 81Q75 67 68 21M82 22Q85 65 99 82L104 81Q91 65 82 22M16 84Q26 77 36 85L28 87Z" />
        <g className="dia-run-leg dia-run-left-back">
          <path className="thread" d="M18 99 24 103 32 96 25 85" />
          <path className="ink" d="M25 103 35 104 26 106 19 101Z" />
        </g>
        <g className="dia-run-leg dia-run-left-front">
          <path className="thread" d="M40 86 48 102 55 101" />
          <path className="ink" d="M46 101 58 101 54 104 46 103Z" />
        </g>
        <g className="dia-run-leg dia-run-right-front">
          <path className="thread" d="M77 84 65 99 59 96" />
          <path className="ink" d="M63 98 70 99 67 102 57 97Z" />
        </g>
        <g className="dia-run-leg dia-run-right-back">
          <path className="thread" d="M90 85Q91 98 99 101L105 98" />
          <path className="ink" d="M98 101 108 98 104 102Z" />
        </g>
      </g>
    </g>
  ),
  horn: (
    <g>
      <g className="dia-horn-grip">
        <path d="M25 58Q43 46 72 21M33 77Q55 71 93 69M26 57 12 63Q8 73 19 81L34 77Q24 67 26 57ZM25 58 30 55Q31 67 40 74L35 76M31 78 35 89M46 77 43 74" />
        <path d="M74 21C52 34 98 94 96 60 95 43 82 16 74 21Z" />
        <path className="hair" d="M73 25C66 33 81 62 91 65 99 65 82 22 73 25M35 56 62 39M39 65 71 55M34 62 45 56M53 65 74 62M14 66 22 64M17 77 26 74M25 57 24 67M38 80 45 78" />
        <path className="ink" d="M76 29Q73 41 91 59 76 50 73 32ZM76 43 84 38Q91 42 87 48L81 50ZM29 56Q36 73 44 73L77 66 94 69 32 78 25 66 34 73ZM11 64Q10 73 18 81L28 77 21 77ZM32 78 40 75 43 85 35 89ZM39 95 44 105 53 103 48 94Z" />
        <path className="thread" d="M31 95C12 87 8 114 49 110C84 107 113 85 95 53" />
        <path fill="white" d="M10 102Q21 100 25 87L32 81Q39 78 39 82L34 87Q39 87 41 91M27 111 38 99 46 97Q54 94 52 90L49 82Q48 77 45 78L39 82M40 86 48 82M43 91 50 87M43 96 51 92" />
        <path className="thread" d="M23 93Q30 89 36 101M95 53C92 47 87 49 90 55Q95 63 99 63Q101 56 95 53" />
      </g>
      <g className="dia-horn-waves">
        <path className="thread" pathLength="1" d="M93 23Q101 28 102 40" />
        <path className="thread" pathLength="1" d="M98 15C106 20 112 31 111 41" />
        <path className="thread" pathLength="1" d="M104 8Q122 19 120 40" />
      </g>
    </g>
  ),
  plane: (
    <g>
      <path d="M28 48Q41 29 59 44 77 39 81 55C104 69 92 89 79 91 60 106 25 95 20 81 4 74 10 51 28 48Z" />
      <path d="M37 47C64 27 77 67 43 67 15 66 61 31 66 62 74 92 11 86 18 65S61 54 48 78Q41 88 30 86M87 67C89 81 53 99 52 82 50 62 96 48 75 76Q62 93 37 91" />
      <path className="hair" d="M29 43C58 23 84 55 52 71S2 69 26 55C45 43 86 50 74 79 68 93 37 102 19 78M16 47C35 41 54 76 34 78 17 80 21 49 60 55S93 98 64 84M45 66Q73 34 79 58M81 95Q100 86 90 65M18 95Q51 102 102 97" />
      <path className="thread" d="M26 66C16 65 4 82 10 94C17 108 52 96 49 73" />
      <path className="ink" d="M11 69Q2 48 39 44 7 53 14 74ZM22 82Q41 97 71 79 42 103 22 82M36 65Q33 53 58 48 38 55 36 65M72 57Q94 57 83 77 88 63 72 57M27 55Q17 67 45 73 16 73 27 55Z" />
      <path className="thread" d="M49 73C47 56 29 61 35 72" />
      <g className="dia-plane-flight">
        <path className="thread" d="M35 72C41 83 71 81 84 42L82 29 109 12 92 39 82 29 72 24 109 12 87 32 84 42 92 39" />
        <path className="red" d="M84 42 82 29 107 14 87 32Z" />
      </g>
    </g>
  ),
  light: (
    <g>
      <g className="dia-beam" stroke="none">
        <path fill="url(#dia-light-pool)" d="M46 49Q67 45 79 74L69 99Q47 108 9 100Z" />
        <path fill="#e01920" opacity=".35" d="M9 100Q36 90 69 99Q49 109 9 100Z" />
      </g>
      <path d="M39 15Q71 16 109 12M39 22 109 20M42 21 54 15 62 21 72 14 81 21 90 14 102 20" />
      <path d="M46 49 66 32Q86 28 95 52L79 74C63 76 45 62 46 49ZM49 47Q68 46 80 72M63 37Q79 39 87 57M56 44 63 39M74 65 82 56" />
      <path className="hair" d="M43 51Q43 68 74 79M47 53 27 86M56 71 43 92M79 74 66 95M44 51 10 97M61 36Q85 37 91 55M51 52Q69 54 75 70M70 69Q51 65 50 55M91 48 101 38M91 58 98 56" />
      <path className="thread" d="M57 40Q57 28 73 30L72 17Q67 9 76 12L73 30Q96 28 89 47" />
      <path className="ink" d="M45 48Q46 61 71 73 51 69 45 58ZM48 48 65 32 77 33 61 38 55 46 69 40 61 47ZM91 46 94 52 79 74 73 66 84 56 78 64 78 58ZM40 17 66 15 41 14ZM59 62 55 65 62 67Z" />
      <path className="dia-lens" stroke="none" fill="#e01920" d="M48 50Q66 49 77 72Q56 69 48 50Z" />
      <path className="thread" d="M89 47 82 54C77 58 75 50 81 50C120 50 111 99 69 99C58 99 74 90 69 99C64 110 1 108 9 100C16 94 54 91 69 99" />
      <path className="dia-current" pathLength="1" d="M89 47 82 54C77 58 75 50 81 50C120 50 111 99 69 99C58 99 74 90 69 99C64 110 1 108 9 100C16 94 54 91 69 99" />
      <path className="red" d="M70 18 75 15 74 30 70 30ZM9 100Q11 107 55 105 21 111 9 103Z" />
    </g>
  ),
  flag: (
    <g>
      <path className="hair" d="M15 103 85 102M36 106 60 105" />
      <path className="ink" d="M49 62 48 73 38 91 31 94 43 95 58 73 61 64ZM62 65 67 83 81 81 85 93 89 76 73 75 71 68Z" />
      <path className="thread dia-flag-line" d="M18 71C47 82 67 109 96 89Q108 81 92 61" />
      <g className="dia-flag-cloth">
        <path d="M30 30C56 2 75 45 110 18Q100 33 98 43L92 61C64 84 47 46 20 69Z" />
        <path d="M29 36Q47 20 65 35C78 45 93 33 99 32M26 56Q41 43 60 55T89 61M38 42Q53 33 65 49" />
        <path className="hair" d="M38 28 54 22M30 42Q50 25 66 41M38 46Q53 46 61 52M69 38Q84 46 95 36M52 58Q75 74 91 57M77 50 99 41M74 29Q91 32 102 23M62 63 75 67" />
        <path className="ink" d="M28 34Q41 13 66 28 43 19 29 41M25 59Q37 48 56 56 40 52 21 67ZM55 32Q74 52 94 39 80 52 69 44ZM72 66Q94 64 100 36L93 62Q84 70 72 66" />
        <path className="thread" d="M92 61Q98 59 96 54L89 62 92 61" />
      </g>
      <path className="thread" d="M9 102 32 19C25 18 31 10 35 13Q39 17 32 20M23 67C13 62 11 70 18 71Q25 73 23 67" />
      <path className="red" d="M32 21 31 25 11 101 8 104Z" />
    </g>
  ),
}

export function Gesture({ stamp }: { stamp: keyof typeof marks }) {
  return (
    <i aria-hidden="true" className={stamp in actionMarks ? 'dia-action-mark' : undefined}>
      <svg className="dia-gesture" viewBox="0 0 120 120" fill="none" stroke="#100e0c"
        strokeLinejoin="round" strokeLinecap="round" strokeWidth="2.4">
        {marks[stamp]}
      </svg>
    </i>
  )
}
