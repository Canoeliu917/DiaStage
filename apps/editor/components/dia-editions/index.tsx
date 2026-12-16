'use client'

import type { SearchCategory } from '@/lib/diamotif-search/catalog'
import { Gesture } from './animated-marks'
import { Players } from './players'
import rehearsal from './rehearsal.png'

const marks = [
  ['scripts', '剧本', 'chair'],
  ['videos', '演出影像', 'camera'],
  ['knowledge', '戏剧知识', 'idea'],
  ['events', '演出', 'curtain'],
  ['opportunities', '招募', 'horn'],
  ['admissions', '院校招生', 'plane'],
  ['venues', '剧场', 'light'],
  ['festivals', '戏剧节', 'flag'],
] as const

export function ResultMark({ category }: { category: SearchCategory }) {
  const mark = marks.find(([id]) => id === category)
  if (!mark) return null
  return (
    <strong className="dia-result-mark" data-stamp={mark[2]}>
      <Gesture key={mark[2]} stamp={mark[2]} />
      {mark[1]}
    </strong>
  )
}

export function EditionScene({ pick }: { pick: (category: SearchCategory) => void }) {
  return (
    <aside className="dia-scene" aria-label="戏剧检索快捷入口">
      <div className="dia-ensemble">
        {marks.map(([id, name, stamp]) => (
          <button key={id} type="button" data-stamp={stamp} onClick={() => pick(id)}>
            <Gesture stamp={stamp} />
            <span>{name}</span>
          </button>
        ))}
      </div>
    </aside>
  )
}

export function Rehearsal({ blackout, onToggle }: { blackout: boolean; onToggle: () => void }) {
  const cue = blackout ? '开灯，回到传声一幕' : '关灯，切到回声一幕'
  return (
    <div className="dia-rehearsal-stage">
      <svg
        id="dia-rehearsal"
        className="dia-rehearsal"
        viewBox="0 70 4800 634"
        role="img"
        aria-label={blackout
          ? '传声人俯身听空椅的回声，演员反向压低重心。搭景师收起景片，执笔人捧起手记朗读。'
          : '传声人向空椅喊话，演员斜跨台阶。搭景师单膝撑住景片，执笔人把传来的话写进手记。'}
      >
        <defs>
          <image id="rehearsal-room" href={rehearsal.src} width="2172" height="724" />
          <clipPath id="rehearsal-desk">
            <path d="M866 392H955V410H1125V440H1073V632L1128 655V682H918V646L1022 621 1016 598V435H866Z M1140 390H1238V440H1140Z" />
          </clipPath>
          <pattern id="rehearsal-ply" width="52" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
            <image href="/visual/ink-stage/yarn.webp" width="52" height="8" preserveAspectRatio="none" />
          </pattern>
        </defs>
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4">
          <g transform={blackout ? 'translate(38 0)' : undefined}>
            <path d="M1053 498Q1055 397 1087 372C1112 349 1161 352 1174 368Q1152 421 1135 505M1069 486Q1085 388 1123 390L1153 387 1120 495M1076 390Q1114 364 1166 380" />
            <path d="M951 509Q943 494 982 493C1020 492 1112 482 1137 501L1129 518 962 523 951 509M969 520L939 669M979 518Q952 634 954 658M1111 518Q1127 570 1154 664M1126 516L1162 666M1062 525L1079 632M1011 522L995 636M963 592Q1066 581 1133 586" />
            <path fill="currentColor" stroke="none" d="M1048 501Q1066 368 1100 366Q1065 382 1059 495ZM1169 361Q1188 364 1156 418L1133 509 1123 508 1157 383Q1159 373 1119 374ZM946 504Q1005 516 1139 496L1134 515 960 519ZM963 521L974 517 945 632ZM1100 518L1126 512 1148 613ZM913 669L960 665 1006 668ZM1076 666L1179 662 1143 670Z" />
            <path strokeWidth="2.5" d="M1071 379Q1108 339 1165 361M1082 402L1067 450M1156 386L1128 477M968 498L1012 497M1018 598L1126 590M953 618L932 655M897 674L1089 669M1130 675L1200 673" />
          </g>
          {!blackout && (
            <g>
              <path d="M1591 626L1733 573 1922 566 1814 625Q1670 622 1588 629L1591 667M1922 564Q1920 586 1923 608L1813 665 1816 623" />
              <path strokeWidth="2.5" d="M1646 609L1712 584M1758 569L1848 568M1604 631L1709 627M1841 619L1915 581M1853 653L1919 611M1623 673L1773 671" />
              <path stroke="none" fill="currentColor" d="M1575 668Q1690 664 1806 661L1818 621 1820 657 1925 605 1910 619 1814 670ZM1584 626L1624 613 1598 629 1590 657ZM1891 569L1927 561 1920 592 1914 570Z" />
            </g>
          )}
          <g transform={blackout ? 'translate(3521 0) scale(.55 1) translate(-3521 0)' : undefined}>
            <path d="M3329 644Q3330 582 3329 529Q3322 345 3331 146L3504 201Q3498 365 3503 607L3329 644M3341 636L3342 166 3491 210 3493 532M3504 201L3568 157Q3564 439 3574 643L3503 607" />
            <path strokeWidth="2.5" d="M3318 293L3325 141 3420 171M3480 187L3506 194 3564 152M3558 190L3563 377M3516 408L3516 601M3509 617L3582 652M3519 645L3607 649" />
            <path stroke="none" fill="currentColor" d="M3329 141L3340 151 3333 285 3324 423ZM3499 195L3538 177 3510 206 3500 362 3496 207 3426 177ZM3563 155L3574 149 3566 327 3579 649 3565 641ZM3524 646L3606 645 3572 651Z" />
          </g>
        </g>
        <Players blackout={blackout} />
        <use href="#rehearsal-room" transform="translate(1050 0)" clipPath="url(#rehearsal-desk)" />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path stroke="currentColor" d="M2003 396Q2113 394 2191 396M2170 418L2193 417M2170 426L2194 425M2154 673L2197 671M1960 674L2024 674" strokeWidth="3" />
          <path stroke="currentColor" d="M2170 423L2194 421 M2167 664Q2183 666 2181 662L2162 652" strokeWidth="5" />
          {!blackout && <path stroke="url(#rehearsal-ply) #b70b0e" strokeWidth="8" d="M3331 146Q3632 366 3858 341" />}
          <g transform={blackout ? 'translate(96 -30)' : 'translate(94 16) rotate(-10 3764 325)'} stroke="currentColor" strokeWidth="4">
            <path fill="#fff" d="M3646 305L3632 308 3651 444Q3716 427 3772 455Q3821 413 3913 407L3887 274 3871 276 3866 258Q3802 264 3764 325Q3721 294 3643 285ZM3643 285L3664 421Q3719 418 3772 451Q3812 399 3896 390L3870 272" />
            <path strokeWidth="2.5" d="M3644 317L3659 432Q3717 421 3754 446M3786 437Q3830 404 3907 399M3673 325Q3687 322 3695 328M3702 329L3743 342M3676 343L3719 350M3681 378Q3718 376 3748 395M3798 343Q3823 317 3852 315M3804 360L3843 341" />
            <path stroke="none" fill="currentColor" d="M3630 302L3643 311 3656 436Q3727 427 3772 454Q3713 438 3646 451ZM3772 454Q3815 409 3906 402L3896 329 3919 412Q3822 417 3772 461Z" />
            <path fill="#fff" d={blackout
              ? 'M3764 325Q3757 290 3694 241L3717 366Q3752 388 3772 450Z'
              : 'M3764 325Q3780 272 3819 225L3831 351Q3786 392 3772 450Z'} />
            <path stroke="url(#rehearsal-ply) #b70b0e" strokeWidth="8" d="M3764 325Q3774 403 3772 455" />
          </g>
          <g stroke="url(#rehearsal-ply) #b70b0e" strokeWidth="8">
            {blackout ? (
              <>
                <path d="M999 358Q1061 400 1158 356Q1292 291 1388 124Q1556 463 1868 505C2187 617 2508 558 2763 427Q3241 587 3416 146Q3567 368 3860 295M3868 425Q3883 429 3893 416" />
                <path strokeWidth="5" d="M1150 354Q1168 378 1167 350M1378 127L1398 116M1858 505L1871 515M2755 417L2771 439M3408 147L3426 155" />
              </>
            ) : (
              <>
                <path d="M875 180Q1008 370 1120 356Q1255 483 1455 420Q1778 500 1942 118Q1954 326 2050 388L2185 391Q2488 419 2717 316C2930 600 3254 458 3324 292L3331 146M3888 468Q3990 456 3952 380" />
                <path strokeWidth="5" d="M1112 353Q1128 377 1128 351M1446 416L1463 427M1934 113L1946 126M2708 321L2723 309M3316 289L3336 295M3321 146Q3330 158 3343 147" />
              </>
            )}
          </g>
        </g>
      </svg>
      <button type="button" className="dia-rehearsal-switch" onClick={onToggle} aria-pressed={blackout}
        title={cue} aria-label={cue} aria-controls="dia-rehearsal" />
    </div>
  )
}
