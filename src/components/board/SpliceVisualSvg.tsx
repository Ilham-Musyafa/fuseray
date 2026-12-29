import type { Locale, SpliceCover, SpliceType, WireType } from '../../types/circuit'

interface SpliceNodeBoardSvgProps {
  spliceType: SpliceType
  spliceCover: SpliceCover
  wireType: WireType
  isPhaseLive: boolean
  isSelected: boolean
  tag: string
  locale: Locale
}

function getLasdopColors(wireType: WireType): { body: string; dark: string; rim: string } {
  if (wireType === 'N') {
    return { body: '#2563EB', dark: '#1D4ED8', rim: '#93C5FD' }
  }
  if (wireType === 'PE') {
    return { body: '#16A34A', dark: '#15803D', rim: '#86EFAC' }
  }
  return { body: '#EF4444', dark: '#B91C1C', rim: '#FCA5A5' }
}

function getWireLeadColor(wireType: WireType): string {
  if (wireType === 'N') return '#0284C7'
  if (wireType === 'PE') return '#16A34A'
  if (wireType === 'L2') return '#1E293B'
  if (wireType === 'L3') return '#64748B'
  return '#92400E'
}

function getSpliceShortLabel(spliceType: SpliceType, locale: Locale): string {
  switch (spliceType) {
    case 'pig-tail':
      return locale === 'en' ? 'Pig Tail' : 'Ekor Babi'
    case 'western-union':
      return locale === 'en' ? 'Western Union' : 'Puntir Lurus'
    case 'wago':
      return 'Wago 3P'
    case 't-joint':
    default:
      return locale === 'en' ? 'T-Joint' : 'Sambungan T'
  }
}

function getSpliceCoverLabel(cover: SpliceCover, locale: Locale): string {
  switch (cover) {
    case 'lasdop':
      return 'Lasdop'
    case 'bare':
      return locale === 'en' ? 'Bare Copper' : 'Tembaga'
    case 'tape':
    default:
      return locale === 'en' ? 'Tape' : 'Isolasi'
  }
}

/**
 * Renders the realistic 48×48 interactive cable splice visual centered at (24, 24)
 * directly over the wire junction on the 2.5D/3D board.
 */
export function SpliceNodeBoardSvg({
  spliceType,
  spliceCover,
  wireType,
  isPhaseLive,
  isSelected,
  tag,
  locale,
}: SpliceNodeBoardSvgProps) {
  const leadColor = getWireLeadColor(wireType)
  const lasdop = getLasdopColors(wireType)
  const isBareDanger = isPhaseLive && spliceCover === 'bare' && spliceType !== 'wago'

  const pillText =
    spliceType === 'wago'
      ? `${tag} · Wago`
      : `${getSpliceShortLabel(spliceType, locale)} · ${getSpliceCoverLabel(spliceCover, locale)}`

  return (
    <g>
      {/* Subtle selection / live voltage / bare-copper hazard aura */}
      {isBareDanger && (
        <circle
          cx={24}
          cy={24}
          r={22}
          fill="rgba(239, 68, 68, 0.16)"
          stroke="#EF4444"
          strokeWidth={1.8}
          strokeDasharray="4 3"
        />
      )}
      {!isBareDanger && isSelected && (
        <circle
          cx={24}
          cy={24}
          r={22}
          fill="rgba(37, 99, 235, 0.14)"
          stroke="#2563EB"
          strokeWidth={2}
        />
      )}
      {!isBareDanger && !isSelected && isPhaseLive && (
        <circle
          cx={24}
          cy={24}
          r={19}
          fill="rgba(245, 158, 11, 0.14)"
          stroke="#F59E0B"
          strokeWidth={1.3}
          strokeOpacity={0.75}
        />
      )}

      {/* Soft contact shadow under splice body */}
      <ellipse cx={24} cy={27} rx={15} ry={10} fill="rgba(15, 23, 42, 0.2)" />

      {spliceType === 'wago' ? (
        /* WAGO 221 3-Port Translucent Lever Connector */
        <g>
          <rect
            x={7}
            y={12}
            width={34}
            height={24}
            rx={5}
            fill="rgba(241, 245, 249, 0.94)"
            stroke="#64748B"
            strokeWidth={1.4}
          />
          {/* Internal copper busbar visible through transparent polycarbonate shell */}
          <rect x={11} y={24} width={26} height={5} rx={1.5} fill="#D97706" stroke="#92400E" strokeWidth={0.7} />
          <line x1={12} y1={25.5} x2={36} y2={25.5} stroke="#FDE68A" strokeWidth={0.8} strokeOpacity={0.85} />
          {/* 3 Signature WAGO Orange Snap Levers */}
          {[11, 20.5, 30].map((lx) => (
            <g key={lx}>
              <rect
                x={lx}
                y={14}
                width={7}
                height={10}
                rx={1.8}
                fill="#F97316"
                stroke="#C2410C"
                strokeWidth={0.9}
              />
              <line x1={lx + 1.5} y1={17} x2={lx + 5.5} y2={17} stroke="#FFEDD5" strokeWidth={0.8} />
            </g>
          ))}
          {/* Wire entry ports at bottom */}
          {[14.5, 24, 33.5].map((px) => (
            <circle key={px} cx={px} cy={33.5} r={2} fill={leadColor} stroke="#334155" strokeWidth={0.6} />
          ))}
        </g>
      ) : spliceCover === 'lasdop' ? (
        /* Conical Ribbed Lasdop Wire-Nut Cap (Color-coded by conductor) */
        <g>
          {/* Wire entry stubs entering base of lasdop */}
          <line x1={18} y1={35} x2={21} y2={28} stroke={leadColor} strokeWidth={3.2} strokeLinecap="round" />
          <line x1={24} y1={37} x2={24} y2={28} stroke={leadColor} strokeWidth={3.2} strokeLinecap="round" />
          <line x1={30} y1={35} x2={27} y2={28} stroke={leadColor} strokeWidth={3.2} strokeLinecap="round" />
          {/* Conical body */}
          <path
            d="M 15 29 L 18 12 Q 24 8 30 12 L 33 29 Z"
            fill={lasdop.body}
            stroke={lasdop.dark}
            strokeWidth={1.3}
            strokeLinejoin="round"
          />
          {/* Molded grip wings / ribs */}
          <line x1={19.5} y1={13} x2={18.2} y2={27} stroke={lasdop.rim} strokeWidth={1.3} strokeLinecap="round" strokeOpacity={0.85} />
          <line x1={24} y1={11.5} x2={24} y2={27.5} stroke={lasdop.rim} strokeWidth={1.4} strokeLinecap="round" strokeOpacity={0.9} />
          <line x1={28.5} y1={13} x2={29.8} y2={27} stroke={lasdop.dark} strokeWidth={1.3} strokeLinecap="round" strokeOpacity={0.6} />
          {/* Flared base skirt */}
          <rect x={14} y={27} width={20} height={4.5} rx={2} fill={lasdop.dark} />
        </g>
      ) : spliceCover === 'tape' ? (
        /* Ribbed Matte-Black PVC Electrical Tape Wrap */
        spliceType === 't-joint' ? (
          <g>
            {/* T-shaped black electrical tape insulation */}
            <rect x={6} y={17.5} width={36} height={11} rx={5} fill="#1E293B" stroke="#0F172A" strokeWidth={1.2} />
            <rect x={18.5} y={22} width={11} height={17} rx={4.5} fill="#1E293B" stroke="#0F172A" strokeWidth={1.2} />
            {/* Diagonal overlapping PVC tape ridges */}
            <line x1={11} y1={18.5} x2={14.5} y2={27.5} stroke="#475569" strokeWidth={1.1} />
            <line x1={17} y1={18.5} x2={20.5} y2={27.5} stroke="#475569" strokeWidth={1.1} />
            <line x1={27} y1={18.5} x2={30.5} y2={27.5} stroke="#475569" strokeWidth={1.1} />
            <line x1={33} y1={18.5} x2={36.5} y2={27.5} stroke="#475569" strokeWidth={1.1} />
            <line x1={19.5} y1={31} x2={28.5} y2={33.5} stroke="#475569" strokeWidth={1.1} />
            {/* Subtle glossy PVC highlight */}
            <line x1={10} y1={20} x2={38} y2={20} stroke="#94A3B8" strokeWidth={1} strokeOpacity={0.45} strokeLinecap="round" />
          </g>
        ) : spliceType === 'pig-tail' ? (
          <g>
            <line x1={19} y1={36} x2={22} y2={29} stroke={leadColor} strokeWidth={3} strokeLinecap="round" />
            <line x1={29} y1={36} x2={26} y2={29} stroke={leadColor} strokeWidth={3} strokeLinecap="round" />
            <rect x={16} y={11} width={16} height={21} rx={7} fill="#1E293B" stroke="#0F172A" strokeWidth={1.3} />
            <line x1={17} y1={16} x2={31} y2={19} stroke="#475569" strokeWidth={1.2} />
            <line x1={17} y1={21} x2={31} y2={24} stroke="#475569" strokeWidth={1.2} />
            <line x1={17} y1={26} x2={31} y2={29} stroke="#475569" strokeWidth={1.2} />
            <line x1={19.5} y1={13.5} x2={19.5} y2={29} stroke="#94A3B8" strokeWidth={1} strokeOpacity={0.4} strokeLinecap="round" />
          </g>
        ) : (
          /* Western Union inline tape sleeve */
          <g>
            <rect x={5} y={18} width={38} height={12} rx={6} fill="#1E293B" stroke="#0F172A" strokeWidth={1.2} />
            {[11, 16.5, 22, 27.5, 33].map((tx) => (
              <line key={tx} x1={tx} y1={19} x2={tx + 3.5} y2={29} stroke="#475569" strokeWidth={1.15} />
            ))}
            <line x1={9} y1={20.5} x2={39} y2={20.5} stroke="#94A3B8" strokeWidth={1} strokeOpacity={0.45} strokeLinecap="round" />
          </g>
        )
      ) : (
        /* BARE / EXPOSED BRAIDED COPPER COILS (Educational Inspect View) */
        spliceType === 't-joint' ? (
          <g>
            {/* Horizontal main copper conductor */}
            <line x1={6} y1={22} x2={42} y2={22} stroke="#B45309" strokeWidth={5.2} strokeLinecap="round" />
            <line x1={6} y1={21.2} x2={42} y2={21.2} stroke="#FBBF24" strokeWidth={1.8} strokeLinecap="round" />
            {/* Vertical branch entering and wrapping tightly around main wire */}
            <line x1={24} y1={24} x2={24} y2={40} stroke="#B45309" strokeWidth={4.5} strokeLinecap="round" />
            <line x1={23.2} y1={25} x2={23.2} y2={39} stroke="#FCD34D" strokeWidth={1.4} strokeLinecap="round" />
            {/* Tight copper wrap coils */}
            {[16, 19.5, 23, 26.5, 30].map((cx) => (
              <rect
                key={cx}
                x={cx}
                y={18}
                width={2.8}
                height={8.4}
                rx={1.4}
                fill="#F59E0B"
                stroke="#92400E"
                strokeWidth={0.8}
              />
            ))}
          </g>
        ) : spliceType === 'pig-tail' ? (
          <g>
            {/* Parallel insulated leads entering bottom */}
            <line x1={18} y1={38} x2={22} y2={30} stroke={leadColor} strokeWidth={3.4} strokeLinecap="round" />
            <line x1={30} y1={38} x2={26} y2={30} stroke={leadColor} strokeWidth={3.4} strokeLinecap="round" />
            {/* Upward helical twisted copper cone */}
            <path
              d="M 20 30 Q 24 27 28 30 L 26.2 13 Q 24 10 21.8 13 Z"
              fill="#D97706"
              stroke="#92400E"
              strokeWidth={1.1}
            />
            {[15, 19, 23, 27].map((cy) => (
              <path
                key={cy}
                d={`M 20.5 ${cy + 1.5} Q 24 ${cy - 1.5} 27.5 ${cy + 1.5}`}
                fill="none"
                stroke="#FDE68A"
                strokeWidth={1.5}
                strokeLinecap="round"
              />
            ))}
          </g>
        ) : (
          /* Western Union inline twisted copper coils */
          <g>
            <line x1={5} y1={24} x2={43} y2={24} stroke="#B45309" strokeWidth={4.6} strokeLinecap="round" />
            <line x1={5} y1={23} x2={43} y2={23} stroke="#FBBF24" strokeWidth={1.4} strokeLinecap="round" />
            {[10, 13.5, 17, 29, 32.5, 36].map((cx) => (
              <rect
                key={cx}
                x={cx}
                y={20}
                width={2.6}
                height={8}
                rx={1.3}
                fill="#F59E0B"
                stroke="#92400E"
                strokeWidth={0.75}
              />
            ))}
            <path d="M 20 21 L 28 27 M 20 27 L 28 21" stroke="#FDE68A" strokeWidth={1.6} strokeLinecap="round" />
          </g>
        )
      )}

      {/* Compact badge pill when selected or bare-danger */}
      {(isSelected || isBareDanger) && (
        <g transform="translate(24, 52)">
          <rect
            x={-48}
            y={-9}
            width={96}
            height={17}
            rx={8.5}
            fill={isBareDanger ? '#FEF2F2' : '#FFFFFF'}
            stroke={isBareDanger ? '#EF4444' : '#CBD5E1'}
            strokeWidth={1.1}
          />
          <text
            x={0}
            y={2.5}
            textAnchor="middle"
            fill={isBareDanger ? '#B91C1C' : '#0F172A'}
            fontFamily="Inter, system-ui, sans-serif"
            fontSize={8.2}
            fontWeight={700}
          >
            {pillText}
          </text>
        </g>
      )}
    </g>
  )
}

/**
 * Crisp copper illustration icons inside the "Sambungan Kabel (Splice)" popover cards (Gambar A style).
 */
export function SpliceCardIconSvg({ type }: { type: SpliceType }) {
  if (type === 't-joint') {
    return (
      <svg width="64" height="36" viewBox="0 0 64 36" aria-hidden="true">
        <line x1="6" y1="12" x2="58" y2="12" stroke="#B45309" strokeWidth="5.5" strokeLinecap="round" />
        <line x1="6" y1="10.8" x2="58" y2="10.8" stroke="#FCD34D" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="32" y1="14" x2="32" y2="32" stroke="#B45309" strokeWidth="5" strokeLinecap="round" />
        <line x1="31" y1="15" x2="31" y2="31" stroke="#FDE68A" strokeWidth="1.5" strokeLinecap="round" />
        {[23, 27, 31, 35, 39].map((x) => (
          <rect key={x} x={x} y="7.5" width="3" height="9" rx="1.5" fill="#F59E0B" stroke="#92400E" strokeWidth="0.9" />
        ))}
      </svg>
    )
  }
  if (type === 'pig-tail') {
    return (
      <svg width="64" height="36" viewBox="0 0 64 36" aria-hidden="true">
        <line x1="8" y1="14" x2="26" y2="18" stroke="#92400E" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="8" y1="24" x2="26" y2="20" stroke="#B45309" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M 24 14 L 54 17 Q 58 19 54 21 L 24 24 Z" fill="#D97706" stroke="#92400E" strokeWidth="1.1" />
        {[28, 34, 40, 46].map((x) => (
          <path key={x} d={`M ${x} 14.5 Q ${x + 3} 19 ${x} 23.5`} fill="none" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" />
        ))}
      </svg>
    )
  }
  if (type === 'western-union') {
    return (
      <svg width="64" height="36" viewBox="0 0 64 36" aria-hidden="true">
        <line x1="6" y1="18" x2="58" y2="18" stroke="#B45309" strokeWidth="5" strokeLinecap="round" />
        <line x1="6" y1="16.8" x2="58" y2="16.8" stroke="#FCD34D" strokeWidth="1.5" strokeLinecap="round" />
        {[15, 19, 23, 39, 43, 47].map((x) => (
          <rect key={x} x={x} y="13.5" width="2.8" height="9" rx="1.4" fill="#F59E0B" stroke="#92400E" strokeWidth="0.85" />
        ))}
        <path d="M 27 14.5 L 37 21.5 M 27 21.5 L 37 14.5" stroke="#FDE68A" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    /* Wago 3-Port Lever Connector Icon */
    <svg width="64" height="36" viewBox="0 0 64 36" aria-hidden="true">
      <rect x="13" y="6" width="38" height="24" rx="5" fill="#F1F5F9" stroke="#64748B" strokeWidth="1.5" />
      <rect x="17" y="20" width="30" height="5" rx="1.5" fill="#D97706" stroke="#92400E" strokeWidth="0.8" />
      {[17, 27.5, 38].map((x) => (
        <g key={x}>
          <rect x={x} y="8.5" width="8.5" height="10.5" rx="2" fill="#F97316" stroke="#C2410C" strokeWidth="1" />
          <line x1={x + 2} y1="12" x2={x + 6.5} y2="12" stroke="#FFEDD5" strokeWidth="1" />
        </g>
      ))}
    </svg>
  )
}

/**
 * Red-vs-Green educational comparison mini-diagram for the AI Mentor
 * "Stop Kontak Seri di Output Saklar" card (Gambar C style).
 */
export function SocketSeriesCompareSvg({ locale }: { locale: Locale }) {
  return (
    <svg
      viewBox="0 0 280 86"
      className="mentor-socket-compare-svg"
      role="img"
      aria-label={
        locale === 'en'
          ? 'Comparison: Wrong socket wired after switch vs Right socket branched before switch'
          : 'Perbandingan: Salah stop kontak setelah saklar vs Benar stop kontak dicabang sebelum saklar'
      }
    >
      {/* Left Panel: WRONG (Red tint) */}
      <rect x="2" y="2" width="132" height="82" rx="10" fill="#FEF2F2" stroke="#FECACA" strokeWidth="1.2" />
      <circle cx="16" cy="15" r="7" fill="#EF4444" />
      <path d="M 13.5 12.5 L 18.5 17.5 M 18.5 12.5 L 13.5 17.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <text x="27" y="18" fill="#991B1B" fontSize="8.5" fontWeight="700" fontFamily="Inter, sans-serif">
        {locale === 'en' ? 'Series (Wrong)' : 'Seri (Salah)'}
      </text>
      {/* Phase enters switch, switch OFF cuts both lamp & socket */}
      <line x1="12" y1="45" x2="36" y2="45" stroke="#B45309" strokeWidth="2.4" />
      {/* Switch box */}
      <rect x="36" y="34" width="22" height="22" rx="4" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.3" />
      <line x1="42" y1="45" x2="53" y2="39" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
      {/* Output dashed dead wire to lamp & socket */}
      <line x1="58" y1="45" x2="86" y2="45" stroke="#94A3B8" strokeWidth="2" strokeDasharray="3 2" />
      <line x1="78" y1="45" x2="78" y2="66" stroke="#94A3B8" strokeWidth="2" strokeDasharray="3 2" />
      <line x1="78" y1="66" x2="96" y2="66" stroke="#94A3B8" strokeWidth="2" strokeDasharray="3 2" />
      {/* Off Lamp */}
      <circle cx="105" cy="36" r="10" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.3" />
      <text x="105" y="39" textAnchor="middle" fill="#64748B" fontSize="7.5" fontWeight="700">OFF</text>
      {/* Dead Socket */}
      <rect x="96" y="55" width="20" height="20" rx="5" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.3" />
      <circle cx="102" cy="65" r="1.8" fill="#64748B" />
      <circle cx="110" cy="65" r="1.8" fill="#64748B" />

      {/* Right Panel: RIGHT (Green tint) */}
      <rect x="146" y="2" width="132" height="82" rx="10" fill="#F0FDF4" stroke="#BBF7D0" strokeWidth="1.2" />
      <circle cx="160" cy="15" r="7" fill="#16A34A" />
      <path d="M 156.8 15 L 159.2 17.5 L 163.5 12.8" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <text x="171" y="18" fill="#166534" fontSize="8.5" fontWeight="700" fontFamily="Inter, sans-serif">
        {locale === 'en' ? 'Branched (Safe)' : 'Cabang (Benar)'}
      </text>
      {/* Main Phase to T-Joint BEFORE switch */}
      <line x1="154" y1="45" x2="196" y2="45" stroke="#B45309" strokeWidth="2.4" />
      {/* Glowing T-Joint node */}
      <circle cx="176" cy="45" r="4.8" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
      {/* Branch straight to Wall Socket (stays 230V LIVE!) */}
      <line x1="176" y1="49" x2="176" y2="66" stroke="#B45309" strokeWidth="2.4" />
      <line x1="176" y1="66" x2="236" y2="66" stroke="#B45309" strokeWidth="2.4" />
      {/* Switch box for Lamp only */}
      <rect x="196" y="34" width="22" height="22" rx="4" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.3" />
      <line x1="202" y1="45" x2="213" y2="45" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" />
      <line x1="218" y1="45" x2="238" y2="45" stroke="#B45309" strokeWidth="2.2" />
      {/* Lamp */}
      <circle cx="250" cy="36" r="10" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.3" />
      <text x="250" y="39" textAnchor="middle" fill="#854D0E" fontSize="7.5" fontWeight="700">L1</text>
      {/* Live Green Socket */}
      <rect x="238" y="55" width="22" height="20" rx="5" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.4" />
      <circle cx="245" cy="65" r="1.8" fill="#15803D" />
      <circle cx="253" cy="65" r="1.8" fill="#15803D" />
    </svg>
  )
}
