import { useRef, useState } from 'react';

import type { PricingContextValue } from '../../features/pricing/usePricing';
import type { OrderLine, PricingPolicy } from '../../types';

type PolicyOptions = {
  policies: PricingPolicy[];
  lines: OrderLine[];
  applyPricingPolicy: PricingContextValue['applyPricingPolicy'];
};

/** Форма передаёт выбранную policy/line/reason прежнему Pricing owner.
 * Изменившийся список не подставляет другую policy при submit; failure не retry. */
export function useOrderPricingPolicyEditor(options: PolicyOptions) {
  const [isPricingModalOpen, setPricingModalOpen] = useState(false);
  const pending = useRef(false);
  const [isPricingPending, setPricingPending] = useState(false);
  const [selectedPricingPolicyId, setSelectedPricingPolicyId] = useState('');
  const [pricingReason, setPricingReason] = useState('');
  const [pricingLineId, setPricingLineId] = useState('');
  const selectedPricingPolicy = options.policies.find(policy => policy.id === selectedPricingPolicyId) ?? options.policies[0];

  const openPricingDialog = () => {
    if (pending.current) return;
    const firstPolicy = options.policies[0];
    if (!firstPolicy) return;
    setSelectedPricingPolicyId(firstPolicy.id);
    setPricingLineId(options.lines[0]?.id ?? '');
    setPricingReason('');
    setPricingModalOpen(true);
  };
  const submitPricingPolicy = async () => {
    if (pending.current) return;
    const policy = options.policies.find(item => item.id === selectedPricingPolicyId);
    if (!policy) return;
    // Ref закрывает same-tick double-submit до React render. Команда не
    // повторяется автоматически: отказ сохраняет intent для явного действия.
    pending.current = true;
    setPricingPending(true);
    try {
      const result = await options.applyPricingPolicy(policy.id, policy.scope === 'line' ? pricingLineId : '', pricingReason);
      if (result.success) setPricingModalOpen(false);
    } finally {
      pending.current = false;
      setPricingPending(false);
    }
  };
  const changePricingModalOpen = (open: boolean) => {
    if (!pending.current) setPricingModalOpen(open);
  };

  return { isPricingModalOpen, setPricingModalOpen: changePricingModalOpen, isPricingPending, selectedPricingPolicyId, setSelectedPricingPolicyId, pricingReason, setPricingReason, pricingLineId, setPricingLineId, selectedPricingPolicy, openPricingDialog, submitPricingPolicy };
}

/** Удаление остаётся отдельной подтверждаемой командой. Пока ответ pending,
 * close/повторный submit не меняют intent; после failure выбор сохраняется. */
export function useOrderDiscountRemoval(removePricingDiscount: PricingContextValue['removePricingDiscount']) {
  const [discountRemovalId, setDiscountRemovalId] = useState('');
  const pending = useRef(false);
  const [isDiscountRemovalPending, setDiscountRemovalPending] = useState(false);
  const submitDiscountRemoval = async () => {
    if (!discountRemovalId || pending.current) return;
    pending.current = true;
    setDiscountRemovalPending(true);
    try {
      const result = await removePricingDiscount(discountRemovalId);
      if (result.success) setDiscountRemovalId('');
    } finally {
      pending.current = false;
      setDiscountRemovalPending(false);
    }
  };
  const closeDiscountRemoval = () => {
    if (!pending.current) setDiscountRemovalId('');
  };
  return { discountRemovalId, setDiscountRemovalId, isDiscountRemovalPending, submitDiscountRemoval, closeDiscountRemoval };
}
