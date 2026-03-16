import express from 'express';
import { prisma } from '../server';
import { authenticate, AuthRequest } from '../middleware/auth';
import { TransactionStatus } from '@prisma/client';

const router = express.Router();

// Get all transactions
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { contractId, status, paymentMethod, paymentType } = req.query;
    const filters: any = {};

    if (contractId) filters.contractId = contractId;
    if (status) filters.status = status;
    if (paymentMethod) filters.paymentMethod = paymentMethod;
    if (paymentType) filters.paymentType = paymentType;

    // Non‑admins should only see transactions related to them.
    // Previously we limited results to `userId` (creator) only which meant
    // a buyer or farmer would miss transactions created by the other party.
    if (req.userRole !== 'ADMIN') {
      // allow transactions the user created OR any transaction belonging
      // to a contract where they are the buyer or farmer
      filters.OR = [
        { userId: req.userId },
        { contract: { farmerId: req.userId } },
        { contract: { buyerId: req.userId } },
      ];
    }

    const transactions = await prisma.transaction.findMany({
      where: filters,
      include: {
        contract: {
          include: {
            farmer: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            buyer: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            product: true
          }
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ transactions });
  } catch (error: any) {
    console.error('Get transactions error:', error);
    res.status(500).json({ message: 'Failed to fetch transactions', error: error.message });
  }
});

// Create transaction
router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { contractId, amount, paymentMethod, paymentType } = req.body;

    if (!contractId || !amount) {
      return res.status(400).json({ message: 'Contract ID and amount are required' });
    }

    // Verify contract exists
    const contract = await prisma.contract.findUnique({
      where: { id: contractId }
    });

    if (!contract) {
      return res.status(404).json({ message: 'Contract not found' });
    }

    // Verify user is part of the contract
    if (contract.farmerId !== req.userId && contract.buyerId !== req.userId && req.userRole !== 'ADMIN') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const transaction = await prisma.transaction.create({
      data: {
        contractId,
        userId: req.userId!,
        amount: parseFloat(amount),
        paymentMethod,
        paymentType,
        status: TransactionStatus.PENDING
      },
      include: {
        contract: {
          include: {
            farmer: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            buyer: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            product: true
          }
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    res.status(201).json({ message: 'Transaction created successfully', transaction });
  } catch (error: any) {
    console.error('Create transaction error:', error);
    res.status(500).json({ message: 'Failed to create transaction', error: error.message });
  }
});

// Update transaction status
router.patch('/:id/status', authenticate, async (req: AuthRequest, res) => {
  try {
    let { status } = req.body as { status: TransactionStatus };
    const transactionId = req.params.id;

    if (!Object.values(TransactionStatus).includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    // business rule: buyers cannot directly mark a transaction fully completed;
    // their completion request should transition to AWAITING_FARMER so the farmer
    // can confirm. Admins and farmers may set COMPLETED directly.
    if (status === TransactionStatus.COMPLETED && req.userRole === 'BUYER') {
      status = TransactionStatus.AWAITING_FARMER;
    }

    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: {
        contract: true
      }
    });

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Check permissions
    const canUpdate =
      req.userRole === 'ADMIN' ||
      transaction.contract.farmerId === req.userId ||
      transaction.contract.buyerId === req.userId;

    if (!canUpdate) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const updatedTransaction = await prisma.transaction.update({
      where: { id: transactionId },
      data: { status },
      include: {
        contract: {
          include: {
            farmer: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            buyer: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            product: true
          }
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    res.json({ message: 'Transaction status updated', transaction: updatedTransaction });
  } catch (error: any) {
    console.error('Update transaction error:', error);
    res.status(500).json({ message: 'Failed to update transaction', error: error.message });
  }
});

// Delete transaction
router.delete('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const transactionId = req.params.id;

    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: {
        contract: true
      }
    });

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Check permissions - only admin can delete transactions
    if (req.userRole !== 'ADMIN') {
      return res.status(403).json({ message: 'Access denied' });
    }

    await prisma.transaction.delete({
      where: { id: transactionId }
    });

    res.json({ message: 'Transaction deleted successfully' });
  } catch (error: any) {
    console.error('Delete transaction error:', error);
    res.status(500).json({ message: 'Failed to delete transaction', error: error.message });
  }
});

export default router;

