import type { Meta, StoryObj } from '@storybook/react-vite'
import { ConfirmDialog } from './ConfirmDialog'

const meta: Meta<typeof ConfirmDialog> = {
  component: ConfirmDialog,
  args: { title: 'Quitter la partie', message: 'Quitter la partie en cours ?', onConfirm: () => {}, onCancel: () => {} },
}

export default meta

export const Default: StoryObj<typeof ConfirmDialog> = {}
