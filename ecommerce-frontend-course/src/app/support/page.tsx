'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
    HelpCircle,
    Truck,
    CreditCard,
    RotateCcw,
    ShieldCheck,
    ChevronDown,
    MessageCircle,
    Mail,
} from 'lucide-react';

const FAQS = [
    {
        q: 'Làm thế nào để theo dõi đơn hàng của tôi?',
        a: 'Bạn có thể đăng nhập vào tài khoản, chọn mục "Tài khoản" → "Đơn hàng của tôi" để xem trạng thái chi tiết từng đơn hàng theo thời gian thực.',
    },
    {
        q: 'Mtiktech hỗ trợ những hình thức thanh toán nào?',
        a: 'Chúng tôi hỗ trợ thanh toán trực tuyến qua mã QR (PayOS - xác nhận tự động ngay lập tức) và thanh toán khi nhận hàng (COD).',
    },
    {
        q: 'Thời gian giao hàng mất bao lâu?',
        a: 'Đơn hàng nội thành được giao trong 1–2 ngày làm việc. Đơn hàng liên tỉnh từ 3–5 ngày làm việc kể từ khi xác nhận.',
    },
    {
        q: 'Chính sách đổi trả và bảo hành như thế nào?',
        a: 'Sản phẩm lỗi do nhà sản xuất được đổi mới trong 7 ngày đầu và bảo hành chính hãng 12–24 tháng tùy theo từng dòng sản phẩm.',
    },
    {
        q: 'Tôi có thể áp dụng mã giảm giá ở đâu?',
        a: 'Tại bước Thanh toán (Checkout), bạn nhập mã giảm giá vào ô "Mã khuyến mãi" và bấm Áp dụng để hệ thống tự động trừ vào tổng đơn hàng.',
    },
];

const SUPPORT_TOPICS = [
    {
        icon: Truck,
        title: 'Vận chuyển & Giao nhận',
        desc: 'Theo dõi đơn hàng, phí ship và thời gian giao hàng toàn quốc.',
    },
    {
        icon: CreditCard,
        title: 'Thanh toán & Hóa đơn',
        desc: 'Hướng dẫn thanh toán QR PayOS, COD và xuất hóa đơn.',
    },
    {
        icon: RotateCcw,
        title: 'Đổi trả & Hoàn tiền',
        desc: 'Quy trình đổi trả 7 ngày và hoàn tiền nhanh chóng.',
    },
    {
        icon: ShieldCheck,
        title: 'Bảo hành chính hãng',
        desc: 'Tra cứu thông tin bảo hành và trung tâm tiếp nhận.',
    },
];

export default function SupportPage() {
    const [openIndex, setOpenIndex] = useState<number | null>(0);

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-5xl mx-auto space-y-12">
                {/* Header */}
                <div className="text-center space-y-3">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-sm font-medium">
                        <HelpCircle className="w-4 h-4" />
                        Trung tâm hỗ trợ Mtiktech
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">
                        Chúng tôi có thể giúp gì cho bạn?
                    </h1>
                    <p className="text-gray-600 max-w-2xl mx-auto">
                        Tìm câu trả lời nhanh cho các thắc mắc về đơn hàng, thanh toán, vận chuyển và bảo hành sản phẩm.
                    </p>
                </div>

                {/* Topic cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {SUPPORT_TOPICS.map((topic) => {
                        const Icon = topic.icon;
                        return (
                            <div
                                key={topic.title}
                                className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
                            >
                                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                                    <Icon className="w-5 h-5" />
                                </div>
                                <h3 className="font-semibold text-gray-900 mb-1.5">{topic.title}</h3>
                                <p className="text-sm text-gray-600 leading-relaxed">{topic.desc}</p>
                            </div>
                        );
                    })}
                </div>

                {/* FAQ */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Câu hỏi thường gặp (FAQ)</h2>
                    <div className="divide-y divide-gray-100">
                        {FAQS.map((item, idx) => {
                            const isOpen = openIndex === idx;
                            return (
                                <div key={item.q} className="py-4">
                                    <button
                                        type="button"
                                        onClick={() => setOpenIndex(isOpen ? null : idx)}
                                        className="w-full flex items-center justify-between text-left gap-4"
                                    >
                                        <span className="font-medium text-gray-900">{item.q}</span>
                                        <ChevronDown
                                            className={`w-5 h-5 text-gray-400 shrink-0 transition-transform ${
                                                isOpen ? 'rotate-180 text-blue-600' : ''
                                            }`}
                                        />
                                    </button>
                                    {isOpen && (
                                        <p className="mt-3 text-sm text-gray-600 leading-relaxed">{item.a}</p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* CTA */}
                <div className="bg-blue-600 rounded-2xl p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6">
                    <div className="space-y-1 text-center sm:text-left">
                        <h3 className="text-xl font-bold">Vẫn cần hỗ trợ thêm?</h3>
                        <p className="text-blue-100 text-sm">
                            Bạn có thể chat với Trợ lý Mtiktech ở góc phải màn hình hoặc gửi yêu cầu trực tiếp cho chúng tôi.
                        </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                        <Link
                            href="/contact"
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-blue-600 font-medium text-sm hover:bg-blue-50 transition-colors"
                        >
                            <Mail className="w-4 h-4" />
                            Liên hệ ngay
                        </Link>
                        <Link
                            href="/product"
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-500 text-white font-medium text-sm hover:bg-blue-400 transition-colors"
                        >
                            <MessageCircle className="w-4 h-4" />
                            Xem sản phẩm
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

