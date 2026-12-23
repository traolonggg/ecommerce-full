import Link from 'next/link';
import { Mail, Phone, MapPin, MessageCircle, Clock } from 'lucide-react';

/**
 * Trang liên hệ tĩnh.
 *
 * Không có form gửi liên hệ tới backend - chủ đích giữ tối giản vì đây
 * không nằm trong phạm vi 39 use case được đặc tả (UsecaseReport.txt).
 * Thông tin liên hệ lấy đúng theo những gì đã hiển thị ở footer
 * (messages/vi.json -> "footer") để nhất quán trên toàn site.
 */
const CONTACT_CHANNELS = [
    {
        icon: Phone,
        label: 'Hotline',
        value: '1900 xxxx xx',
        hint: '8:00 - 21:00, tất cả các ngày trong tuần',
    },
    {
        icon: Mail,
        label: 'Email',
        value: 'support@mtiktech.vn',
        href: 'mailto:support@mtiktech.vn',
        hint: 'Phản hồi trong vòng 24 giờ làm việc',
    },
    {
        icon: MapPin,
        label: 'Địa chỉ',
        value: '123 Đường ABC, Quận 1, TP.HCM',
        hint: 'Giờ mở cửa: 9:00 - 18:00 (Thứ 2 - Thứ 7)',
    },
];

export default function ContactPage() {
    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto space-y-10">
                <div className="text-center space-y-3">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-sm font-medium">
                        <MessageCircle className="w-4 h-4" />
                        Liên hệ Mtiktech
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">
                        Liên hệ với chúng tôi
                    </h1>
                    <p className="text-gray-600 max-w-xl mx-auto">
                        Cần hỗ trợ nhanh hơn? Mở khung chat trợ lý ở góc phải màn hình, hoặc liên hệ qua các kênh dưới đây.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    {CONTACT_CHANNELS.map((channel) => {
                        const Icon = channel.icon;
                        const content = (
                            <>
                                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                                    <Icon className="w-5 h-5" />
                                </div>
                                <h3 className="font-semibold text-gray-900 mb-1">{channel.label}</h3>
                                <p className="text-gray-900 font-medium mb-1 break-words">{channel.value}</p>
                                <p className="text-xs text-gray-500 flex items-center gap-1">
                                    <Clock className="w-3 h-3 shrink-0" />
                                    {channel.hint}
                                </p>
                            </>
                        );

                        return channel.href ? (
                            <a
                                key={channel.label}
                                href={channel.href}
                                className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow block"
                            >
                                {content}
                            </a>
                        ) : (
                            <div
                                key={channel.label}
                                className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm"
                            >
                                {content}
                            </div>
                        );
                    })}
                </div>

                <div className="bg-blue-600 rounded-2xl p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6">
                    <div className="space-y-1 text-center sm:text-left">
                        <h3 className="text-xl font-bold">Cần tra cứu câu hỏi thường gặp?</h3>
                        <p className="text-blue-100 text-sm">
                            Xem nhanh các câu hỏi về đơn hàng, thanh toán, vận chuyển và bảo hành.
                        </p>
                    </div>
                    <Link
                        href="/support"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-blue-600 font-medium text-sm hover:bg-blue-50 transition-colors shrink-0"
                    >
                        Xem trang Hỗ trợ
                    </Link>
                </div>
            </div>
        </div>
    );
}
