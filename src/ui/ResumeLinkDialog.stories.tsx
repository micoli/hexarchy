import type { Meta, StoryObj } from '@storybook/react-vite'
import { ResumeLinkDialog } from './ResumeLinkDialog'

const meta: Meta<typeof ResumeLinkDialog> = {
  component: ResumeLinkDialog,
  args: { link: 'https://example.org/hexarchy/?join=VTEVQ&resume=b463f1d3-3a30-4814-9ae4-517846710162', onClose: () => {} },
}

export default meta

export const Default: StoryObj<typeof ResumeLinkDialog> = {}
