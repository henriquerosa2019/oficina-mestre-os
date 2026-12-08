import { describe, expect, it } from "vitest";
import { approveStatus, canReview, currency, itemTotal, moneyToCents, totalItems, whatsappUrl, type BudgetItem } from "@/lib/budget";
const part: BudgetItem = { id: "1", description: "Pastilha de freio", quantity: "2", price: "120,50" };
const labor: BudgetItem = { id: "2", description: "Troca das pastilhas", quantity: "1", price: "150,00" };
describe("Orçamento da OS", () => {
  it("multiplica quantidade pelo valor da peça", () => { expect(itemTotal(part)).toBe(24100); });
  it("soma peças e mão de obra sem erro de centavos", () => { expect(totalItems([part, labor])).toBe(39100); expect(currency(39100)).toContain("391,00"); });
  it("interpreta valores brasileiros e decimais", () => { expect(moneyToCents("1.234,56")).toBe(123456); expect(moneyToCents("120.50")).toBe(12050); expect(moneyToCents("-50")).toBe(0); });
  it("exige diagnóstico e itens válidos antes da apresentação", () => { expect(canReview("Pastilhas gastas", [part], [labor])).toBe(true); expect(canReview("", [part], [labor])).toBe(false); expect(canReview("Pastilhas gastas", [], [])).toBe(false); expect(canReview("Freio", [{ ...part, quantity: "0" }], [])).toBe(false); expect(canReview("Freio", [{ ...part, description: "" }], [])).toBe(false); });
  it("compartilha orçamento para o WhatsApp com DDD e valor", () => { const url = whatsappUrl("(11) 99999-1234", "Total: R$ 391,00"); expect(url).toBe("https://wa.me/5511999991234?text=Total%3A%20R%24%20391%2C00"); expect(whatsappUrl("5511999991234", "Olá")).toContain("wa.me/5511999991234?"); expect(whatsappUrl("123", "Orçamento")).toBe(null); });
  it("só autoriza execução após confirmação de aprovação do orçamento apresentado", () => { expect(approveStatus("draft", true)).toBe("draft"); expect(approveStatus("waiting", false)).toBe("waiting"); expect(approveStatus("waiting", true)).toBe("approved"); });
});
