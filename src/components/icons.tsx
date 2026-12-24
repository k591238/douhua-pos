import type { ReactNode } from 'react'

/** 自製圖示：24 格、實心幾何造型，顏色跟著文字。直接寫在程式裡，離線也能顯示 */
function Icon({ className = 'size-6', children }: { className?: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={`inline-block shrink-0 ${className}`}>
      {children}
    </svg>
  )
}

type Props = { className?: string }

/** 一碗豆花，上面三顆配料 */
export const BowlIcon = (p: Props) => (
  <Icon {...p}>
    <circle cx="7" cy="7.6" r="2" />
    <circle cx="12" cy="5" r="2" />
    <circle cx="17" cy="7.6" r="2" />
    <path d="M2 11.5h20a10 10 0 0 1-6 8.2V21a.8.8 0 0 1-.8.8H8.800a.8.8 0 0 1-.8-.8v-1.300a10 10 0 0 1-6-8.200z" />
  </Icon>
)

/** 計算機 */
export const CalculatorIcon = (p: Props) => (
  <Icon {...p}>
    <path
      fillRule="evenodd"
      d="M7 2h10a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zm.8 3.200a.8.8 0 0 0-.8.8v2.600a.8.8 0 0 0 .8.8h8.400a.8.8 0 0 0 .8-.8V6a.8.8 0 0 0-.8-.8zM8.500 12a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zm7 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zm-7 4.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zm7 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z"
    />
  </Icon>
)

/** 收據 */
export const ReceiptIcon = (p: Props) => (
  <Icon {...p}>
    <path
      fillRule="evenodd"
      d="M4.500 3.500A1.500 1.500 0 0 1 6 2h12a1.500 1.500 0 0 1 1.500 1.500V22L17 20.200 14.500 22 12 20.200 9.500 22 7 20.200 4.500 22zM8 6.800v2.200h8V6.800zm0 4.700v2.200h5.500v-2.200z"
    />
  </Icon>
)

/** 調整滑桿 */
export const SlidersIcon = (p: Props) => (
  <Icon {...p}>
    <path
      fillRule="evenodd"
      d="M15.500 3a4.200 4.200 0 0 1 4.050 3.100H22v2.300h-2.450a4.200 4.200 0 0 1-8.100 0H2V6.100h9.450A4.200 4.200 0 0 1 15.500 3zm0 2.400a1.850 1.850 0 1 0 0 3.700 1.850 1.850 0 0 0 0-3.700zM8.500 12.600a4.200 4.200 0 0 1 4.050 3.100H22V18h-9.450a4.200 4.200 0 0 1-8.100 0H2v-2.300h2.450a4.200 4.200 0 0 1 4.050-3.100zm0 2.400a1.850 1.850 0 1 0 0 3.700 1.850 1.850 0 0 0 0-3.700z"
    />
  </Icon>
)

const Line = ({ d, ...p }: Props & { d: string }) => (
  <Icon {...p}>
    <path d={d} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </Icon>
)

export const PencilIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M15.200 3.600a2.400 2.400 0 0 1 3.400 0l1.800 1.800a2.400 2.400 0 0 1 0 3.400L9 20.200 3.600 21.300a.8.8 0 0 1-.9-.9L3.800 15z" />
  </Icon>
)
export const CloseIcon = (p: Props) => <Line {...p} d="M5.500 5.500l13 13M18.500 5.500l-13 13" />
export const CheckIcon = (p: Props) => <Line {...p} d="M4.500 12.500l5 5 10-11" />
export const ChevronIcon = ({ up = false, ...p }: Props & { up?: boolean }) => (
  <Line {...p} d={up ? 'M5 15.500l7-7 7 7' : 'M5 8.500l7 7 7-7'} />
)
