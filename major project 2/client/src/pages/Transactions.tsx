import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import axios from 'axios'
import { format } from 'date-fns'
import { CreditCard, CheckCircle, XCircle, FileText, DollarSign, Calendar, Filter, Trash2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { Transaction } from '../types'

const Transactions = () => {
  const [statusFilter, setStatusFilter] = useState('')
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('')
  const [paymentTypeFilter, setPaymentTypeFilter] = useState('')
  const { t } = useTranslation()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  // Mutation to update transaction status
  const updateStatusMutation = useMutation({
    mutationFn: async ({ transactionId, status }: { transactionId: string; status: string }) => {
      const res = await axios.patch(`/api/transactions/${transactionId}/status`, { status })
      return res.data
    },
    onSuccess: (_data, variables) => {
      // if the list is currently filtered by status and the new status doesn't match,
      // clear the filter so the updated transaction remains visible to the user.
      if (statusFilter && statusFilter !== variables.status) {
        setStatusFilter('')
      }

      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      // show a quick confirmation so the user knows the update succeeded
      alert(t('transaction.paymentStatus') + ': ' + t(`transaction.${variables.status.toLowerCase()}`))
    },
  })

  // Mutation to delete transaction
  const deleteTransactionMutation = useMutation({
    mutationFn: async (transactionId: string) => {
      const res = await axios.delete(`/api/transactions/${transactionId}`)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
    },
  })

  const { data: transactionsData, isLoading } = useQuery({
    queryKey: ['transactions', statusFilter, paymentMethodFilter, paymentTypeFilter],
    queryFn: async () => {
      const params: any = {}
      if (statusFilter) params.status = statusFilter
      if (paymentMethodFilter) params.paymentMethod = paymentMethodFilter
      const res = await axios.get('/api/transactions', { params })
      return res.data.transactions as Transaction[]
    },
  })

  let transactions = transactionsData || []

  // Filter by payment type on client side (if needed)
  if (paymentTypeFilter) {
    transactions = transactions.filter((t) => t.paymentType === paymentTypeFilter)
  }

  // Get unique payment methods and types for filters
  const paymentMethods = Array.from(
    new Set(transactions.map((t) => t.paymentMethod).filter((method): method is string => Boolean(method)))
  ).sort()

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-700'
      case 'AWAITING_FARMER':
        return 'bg-indigo-100 text-indigo-700'
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-700'
      case 'FAILED':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const getPaymentMethodColor = (method: string) => {
    switch (method?.toLowerCase()) {
      case 'upi':
        return 'bg-blue-100 text-blue-700'
      case 'bank_transfer':
      case 'neft':
      case 'rtgs':
        return 'bg-purple-100 text-purple-700'
      case 'cash':
        return 'bg-green-100 text-green-700'
      case 'cheque':
        return 'bg-orange-100 text-orange-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const getPaymentTypeColor = (type: string) => {
    switch (type) {
      case 'ADVANCE':
        return 'bg-blue-100 text-blue-700'
      case 'PARTIAL':
        return 'bg-yellow-100 text-yellow-700'
      case 'FINAL':
        return 'bg-green-100 text-green-700'
      case 'REFUND':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const formatPaymentMethod = (method: string) => {
    if (!method) return t('common.na') || 'N/A'
    
    // Map payment method codes to translation keys
    const methodMap: Record<string, string> = {
      'cash': t('transaction.cash'),
      'bank_transfer': t('transaction.bankTransfer'),
      'upi': t('transaction.upi'),
      'cheque': t('transaction.cheque'),
      'neft': t('transaction.neft'),
      'rtgs': t('transaction.rtgs'),
      'imps': t('transaction.imps'),
      'card': t('transaction.card'),
      'digital_wallet': t('transaction.digitalWallet'),
      'paytm': t('transaction.paytm'),
      'google_pay': t('transaction.googlePay'),
      'amazon_pay': t('transaction.amazonPay'),
      'phonepe': t('transaction.phonePe'),
    };
    
    const translated = methodMap[method.toLowerCase()] || method
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
    
    return translated;
  }

  // Translation mapping for payment types
  const getTranslatedPaymentType = (type: string) => {
    const typeMap: Record<string, string> = {
      'ADVANCE': t('transaction.advance'),
      'FINAL': t('transaction.final'),
      'REFUND': t('transaction.refund'),
    };
    return typeMap[type] || type;
  }

  const totalAmount = transactions
    .filter((t) => t.status === 'COMPLETED')
    .reduce((sum, t) => sum + t.amount, 0)

  const pendingAmount = transactions
    .filter((t) => t.status === 'PENDING' || t.status === 'AWAITING_FARMER')
    .reduce((sum, t) => sum + t.amount, 0)

  // Function to toggle transaction status
  const toggleTransactionStatus = (transactionId: string, currentStatus: string) => {
    let newStatus = currentStatus

    if (currentStatus === 'PENDING') {
      if (user?.role === 'BUYER') {
        // when buyer marks done, wait for farmer
        newStatus = 'AWAITING_FARMER'
      } else {
        // farmer/admin can complete immediately
        newStatus = 'COMPLETED'
      }
    } else if (currentStatus === 'AWAITING_FARMER') {
      // only farmer/admin should confirm
      if (user?.role === 'FARMER' || user?.role === 'ADMIN') {
        newStatus = 'COMPLETED'
      } else {
        // buyer clicking again can cancel back to pending
        newStatus = 'PENDING'
      }
    } else if (currentStatus === 'COMPLETED') {
      newStatus = 'PENDING' // allow roll‑back for flexibility
    }

    updateStatusMutation.mutate({ transactionId, status: newStatus })
  }

  // Function to delete a transaction
  const handleDeleteTransaction = (transactionId: string) => {
    if (window.confirm(t('transaction.confirmDelete'))) {
      deleteTransactionMutation.mutate(transactionId)
    }
  }

  if (isLoading) {
    return <div className="text-center py-12">{t('common.loading')}...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">{t('transaction.transactionList')}</h1>
        <p className="text-gray-600 mt-1">{t('transaction.transactionManagement')}</p>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-gray-400" />
          <h2 className="text-lg font-semibold text-gray-900">{t('common.filter')}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('common.status')}</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input"
            >
              <option value="">{t('common.all')} {t('common.status')}</option>
              <option value="PENDING">{t('transaction.pending')}</option>
              <option value="AWAITING_FARMER">{t('transaction.awaiting_farmer')}</option>
              <option value="COMPLETED">{t('transaction.completed')}</option>
              <option value="FAILED">{t('transaction.failed')}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('transaction.paymentMethod')}</label>
            <select
              value={paymentMethodFilter}
              onChange={(e) => setPaymentMethodFilter(e.target.value)}
              className="input"
            >
              <option value="">{t('common.all')} {t('transaction.paymentMethod')}</option>
              {paymentMethods.map((method) => (
                <option key={method} value={method}>
                  {formatPaymentMethod(method)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('transaction.paymentType')}</label>
            <select
              value={paymentTypeFilter}
              onChange={(e) => setPaymentTypeFilter(e.target.value)}
              className="input"
            >
              <option value="">{t('common.all')} {t('transaction.paymentType')}</option>
              <option value="ADVANCE">{t('transaction.advance')}</option>
              <option value="FINAL">{t('transaction.final')}</option>
              <option value="REFUND">{t('transaction.refund')}</option>
            </select>
          </div>
        </div>
        {(statusFilter || paymentMethodFilter || paymentTypeFilter) && (
          <button
            onClick={() => {
              setStatusFilter('')
              setPaymentMethodFilter('')
              setPaymentTypeFilter('')
            }}
            className="mt-4 text-sm text-primary-600 hover:underline"
          >
            {t('common.reset')}
          </button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">{t('transaction.totalTransactions')}</p>
              <p className="text-2xl font-bold text-gray-900">{transactions.length}</p>
            </div>
            <CreditCard className="w-8 h-8 text-primary-500" />
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">{t('transaction.amount')}</p>
              <p className="text-2xl font-bold text-green-600">₹{totalAmount.toLocaleString()}</p>
            </div>
            <DollarSign className="w-8 h-8 text-green-500" />
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">{t('transaction.pendingPayment')}</p>
              <p className="text-2xl font-bold text-yellow-600">
                ₹{pendingAmount.toLocaleString()}
              </p>
            </div>
            <Calendar className="w-8 h-8 text-yellow-500" />
          </div>
        </div>
      </div>

      {/* Transactions List */}
      {transactions.length === 0 ? (
        <div className="card text-center py-12">
          <CreditCard className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">{t('transaction.transactionList')}</h3>
          <p className="text-gray-600">{t('transaction.transactionManagement')}</p>
        </div>
      ) : (
        <div className="card">
          <div className="space-y-4">
            {transactions.map((transaction) => (
              <div
                key={transaction.id}
                className="p-4 bg-gray-50 rounded-lg border border-gray-200 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <FileText className="w-5 h-5 text-gray-400" />
                      <div>
                        <h3 className="font-semibold text-gray-900">
                          {transaction.contract?.product?.name}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {t('transaction.contractWith')}
                          {transaction.contract?.farmer?.name ||
                            transaction.contract?.buyer?.name}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-3">
                      <div>
                        <p className="text-xs text-gray-600">{t('transaction.amount')}</p>
                        <p className="font-medium text-gray-900">
                          ₹{transaction.amount.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">{t('common.date')}</p>
                        <p className="font-medium text-gray-900">
                          {format(new Date(transaction.transactionDate), 'MMM dd, yyyy')}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 mb-1">{t('transaction.paymentMethod')}</p>
                        {transaction.paymentMethod ? (
                          <span
                            className={`text-xs px-2 py-1 rounded-full font-medium inline-block ${getPaymentMethodColor(
                              transaction.paymentMethod
                            )}`}
                          >
                            {formatPaymentMethod(transaction.paymentMethod)}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">{t('common.na')}</span>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 mb-1">{t('transaction.paymentType')}</p>
                        {transaction.paymentType ? (
                          <span
                            className={`text-xs px-2 py-1 rounded-full font-medium inline-block ${getPaymentTypeColor(
                              transaction.paymentType
                            )}`}
                          >
                            {getTranslatedPaymentType(transaction.paymentType)}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">{t('common.na')}</span>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 mb-1">{t('common.status')}</p>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs px-2 py-1 rounded-full font-medium inline-block ${getStatusColor(
                              transaction.status
                            )}`}
                          >
                            {t(`transaction.${transaction.status.toLowerCase()}`) || transaction.status}
                          </span>
                          {(user?.role === 'ADMIN' ||
                            user?.id === transaction.contract?.farmer?.id ||
                            user?.id === transaction.contract?.buyer?.id) && (
                            <div className="flex gap-1">
                              <button
                                onClick={() => toggleTransactionStatus(transaction.id, transaction.status)}
                                className="p-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                                title={
                                  transaction.status === 'PENDING'
                                    ? user?.role === 'BUYER'
                                      ? `${t('transaction.markAsComplete')} (${t('transaction.awaiting_farmer')})`
                                      : t('transaction.markAsComplete')
                                    : transaction.status === 'AWAITING_FARMER'
                                    ? user?.role === 'FARMER' || user?.role === 'ADMIN'
                                      ? t('transaction.accept_by_farmer')
                                      : t('transaction.markAsPending')
                                    : t('transaction.markAsPending')
                                }
                              >
                                {transaction.status === 'PENDING' ? (
                                  <CheckCircle className="w-3 h-3" />
                                ) : (
                                  <XCircle className="w-3 h-3" />
                                )}
                              </button>
                              {user?.role === 'ADMIN' && (
                                <button
                                  onClick={() => handleDeleteTransaction(transaction.id)}
                                  className="p-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
                                  title={t('transaction.delete')}
                                  disabled={deleteTransactionMutation.isPending}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default Transactions

