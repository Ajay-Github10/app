import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DollarSign, Download, Receipt } from "lucide-react";

export default function StudentFees() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/student-portal/fees").then(({ data: res }) => setData(res.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>;

  const downloadReceipt = (paymentId) => {
    const url = `${process.env.REACT_APP_BACKEND_URL}/api/receipt/${paymentId}/pdf`;
    window.open(url, "_blank");
  };

  return (
    <div data-testid="student-fees-page" className="space-y-4">
      <div>
        <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Finance</p>
        <h1 className="font-heading text-2xl font-bold tracking-tight">Fee Receipts / शुल्क पावत्या</h1>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border"><CardContent className="p-4 text-center">
          <p className="text-xl font-heading font-bold">Rs {(data?.total_fees || 0).toLocaleString("en-IN")}</p>
          <p className="text-xs text-muted-foreground">Total Fee</p>
        </CardContent></Card>
        <Card className="border"><CardContent className="p-4 text-center">
          <p className="text-xl font-heading font-bold text-green-600">Rs {(data?.paid || 0).toLocaleString("en-IN")}</p>
          <p className="text-xs text-muted-foreground">Paid</p>
        </CardContent></Card>
        <Card className="border"><CardContent className="p-4 text-center">
          <p className={`text-xl font-heading font-bold ${(data?.balance || 0) > 0 ? "text-red-600" : "text-green-600"}`}>Rs {(data?.balance || 0).toLocaleString("en-IN")}</p>
          <p className="text-xs text-muted-foreground">Balance</p>
        </CardContent></Card>
      </div>

      {(data?.balance || 0) > 0 && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-sm text-amber-700">
          You have a pending balance of Rs {data.balance.toLocaleString("en-IN")}. Please contact the academy office. / कृपया कार्यालयाशी संपर्क साधा.
        </div>
      )}

      {/* Payments */}
      <Card className="border border-border">
        <CardContent className="p-0 divide-y divide-border">
          {(data?.payments || []).map(p => (
            <div key={p.id} className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-green-50"><Receipt className="w-4 h-4 text-green-600" /></div>
                <div>
                  <p className="text-sm font-medium">{p.receipt_number}</p>
                  <p className="text-xs text-muted-foreground">{p.created_at?.split("T")[0]} | {p.payment_method?.toUpperCase()}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-green-600">Rs {p.amount?.toLocaleString("en-IN")}</span>
                <Button variant="outline" size="sm" onClick={() => downloadReceipt(p.id)} data-testid={`download-receipt-${p.receipt_number}`}>
                  <Download className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))}
          {(!data?.payments || data.payments.length === 0) && (
            <div className="text-center py-8 text-muted-foreground text-sm">No payment records</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
