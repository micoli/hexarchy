import type { Meta, StoryObj } from '@storybook/react-vite'
import { Dialog } from './Dialog'

const meta: Meta<typeof Dialog> = {
  component: Dialog,
  args: { title: 'Dialogue', closeLabel: 'Fermer', onClose: () => {}, children: <p className="hint">Contenu du dialogue</p> },
}

export default meta

export const Default: StoryObj<typeof Dialog> = {}
