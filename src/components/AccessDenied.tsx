import { ShieldAlert } from "lucide-react";
import Card from "./ui/Card";
import Button from "./ui/Button";

interface Props {
  message?: string;
  onBack: () => void;
}

export default function AccessDenied({
  message = "Role Anda tidak memiliki izin untuk membuka halaman ini.",
  onBack,
}: Props) {
  return (
    <div className="max-w-md mx-auto mt-16">
      <Card className="text-center space-y-3">
        <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center mx-auto">
          <ShieldAlert size={22} className="text-red-600" />
        </div>
        <h2 className="text-base font-bold text-gray-900">Akses Ditolak</h2>
        <p className="text-sm text-gray-500">{message}</p>
        <Button onClick={onBack} className="justify-center">
          Kembali ke Dashboard
        </Button>
      </Card>
    </div>
  );
}
