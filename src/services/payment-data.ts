import { PaymentMethodOption, VoucherCode } from "@/types/payment";

export const PAYMENT_METHODS: PaymentMethodOption[] = [
  {
    id: "vnpay",
    title: "Cổng thanh toán VNPAY (Khuyên dùng)",
    subtitle: "Hỗ trợ VNPAY-QR, Thẻ ATM nội địa (NCB, VCB,...), Thẻ quốc tế Visa/Mastercard",
    badge: "Tự động kích hoạt",
    badgeType: "success",
    feeLabel: "Miễn phí",
  },
  {
    id: "sepay",
    title: "Cổng thanh toán SePay",
    subtitle: "Chuyển khoản ngân hàng tự động quét mã QR qua SePay Open Banking",
    badge: "Sắp tới",
    badgeType: "neutral",
    feeLabel: "Miễn phí",
    disabled: true,
  },
];

export const AVAILABLE_VOUCHERS: Record<string, VoucherCode> = {
  RAKUSHU: {
    code: "RAKUSHU",
    description: "Giảm 10% đặc quyền thành viên Rakushu",
    discountPercent: 10,
  },
  TIETKIEM: {
    code: "TIETKIEM",
    description: "Ưu đãi thanh toán thông minh giảm 15%",
    discountPercent: 15,
  },
  JLPTN2: {
    code: "JLPTN2",
    description: "Học bổng JLPT: Giảm ngay 50.000 ₫",
    discountAmount: 50000,
  },
  VIP2026: {
    code: "VIP2026",
    description: "Voucher thành viên VIP: Giảm 100.000 ₫",
    discountAmount: 100000,
  },
};

export const BANK_DETAILS = {
  bankName: "Vietcombank (Ngân hàng TMCP Ngoại thương Việt Nam)",
  shortBank: "Vietcombank",
  accountNumber: "1038 8899 2026",
  accountName: "CONG TY CO PHAN CONG NGHE RAKUSHU",
  branch: "Chi nhánh Hội Sở - Hà Nội",
};

export function formatVND(amount: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount);
}
