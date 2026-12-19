import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { emptyForm, type ResumeExtractionSummary } from '../api/referralApplication.api';
import { MyInformationCard } from './MyInformationStep';
import { ResumeUploadCard } from './ResumeUploadStep';

describe('ResumeUploadCard', () => {
  it('validates file type, empty files, and 5 MB max size before uploading', () => {
    const onUpload = vi.fn();
    render(
      <ResumeUploadCard
        uploading={false}
        removing={false}
        saving={false}
        onUpload={onUpload}
        onRemove={vi.fn()}
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />,
    );

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;

    const badType = new File(['hello'], 'resume.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [badType] } });
    expect(screen.getByRole('alert')).toHaveTextContent('Please upload a PDF, DOC, or DOCX file.');
    expect(onUpload).not.toHaveBeenCalled();

    const emptyFile = new File([], 'empty.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [emptyFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent('Please select a valid resume file.');
    expect(onUpload).not.toHaveBeenCalled();

    const tooLarge = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(input, { target: { files: [tooLarge] } });
    expect(screen.getByRole('alert')).toHaveTextContent('The resume file must be smaller than 5 MB.');
    expect(onUpload).not.toHaveBeenCalled();

    const validPdf = new File([new Uint8Array(1024 * 1024)], 'V_Ramakrishnan_Resume.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(input, { target: { files: [validPdf] } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(onUpload).toHaveBeenCalledWith(validPdf);
  });

  it('supports drag-and-drop, file card preview/remove, and navigation actions', () => {
    const onUpload = vi.fn();
    const onRemove = vi.fn();
    const onBack = vi.fn();
    const onContinue = vi.fn();
    const localFile = new File([new Uint8Array(Math.round(1.2 * 1024 * 1024))], 'V_Ramakrishnan_Resume.pdf', {
      type: 'application/pdf',
    });

    const createObjUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-pdf');
    const revokeObjUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    render(
      <ResumeUploadCard
        fileName="V_Ramakrishnan_Resume.pdf"
        localFile={localFile}
        uploading={false}
        removing={false}
        saving={false}
        onUpload={onUpload}
        onRemove={onRemove}
        onBack={onBack}
        onContinue={onContinue}
      />,
    );

    expect(screen.getByText('V_Ramakrishnan_Resume.pdf')).toBeInTheDocument();
    expect(screen.getByText('1.2 MB')).toBeInTheDocument();

    const dropzone = screen.getByRole('button', { name: 'Upload resume file' });
    const droppedDocx = new File(['docx'], 'updated.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    fireEvent.drop(dropzone, { dataTransfer: { files: [droppedDocx] } });
    expect(onUpload).toHaveBeenCalledWith(droppedDocx);

    fireEvent.click(screen.getByRole('button', { name: 'Preview resume' }));
    expect(screen.getByRole('dialog', { name: 'Resume preview' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close preview' }));
    expect(screen.queryByRole('dialog', { name: 'Resume preview' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove resume' }));
    expect(onRemove).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Save & Continue/i }));
    expect(onContinue).toHaveBeenCalledTimes(1);

    createObjUrl.mockRestore();
    revokeObjUrl.mockRestore();
  });

  it('shows extracting banner while uploading and success summary with Review & Confirm after extraction', () => {
    const onContinue = vi.fn();
    const extraction: ResumeExtractionSummary = {
      status: 'Succeeded',
      personalFieldsCount: 5,
      workCount: 2,
      educationCount: 1,
      skillsCount: 6,
      languagesCount: 2,
      certificationsCount: 1,
      extractedSections: ['Personal Information', 'Work Experience', 'Education', 'Skills'],
    };

    const { rerender } = render(
      <ResumeUploadCard
        fileName="Dharshan_Resume.pdf"
        uploading
        removing={false}
        saving={false}
        onUpload={vi.fn()}
        onRemove={vi.fn()}
        onBack={vi.fn()}
        onContinue={onContinue}
      />,
    );

    expect(screen.getByText(/Extracting details from your resume/i)).toBeInTheDocument();

    rerender(
      <ResumeUploadCard
        fileName="Dharshan_Resume.pdf"
        uploading={false}
        removing={false}
        saving={false}
        extraction={extraction}
        onUpload={vi.fn()}
        onRemove={vi.fn()}
        onBack={vi.fn()}
        onContinue={onContinue}
      />,
    );

    expect(screen.getByText('Resume Processed Successfully!')).toBeInTheDocument();
    expect(screen.getByText('Personal information extracted')).toBeInTheDocument();
    expect(screen.getByText('Work experience extracted')).toBeInTheDocument();
    expect(screen.getByText('Education details extracted')).toBeInTheDocument();
    expect(screen.getByText('Skills extracted')).toBeInTheDocument();

    const reviewButtons = screen.getAllByRole('button', { name: /Review & Confirm/i });
    fireEvent.click(reviewButtons[0] as HTMLElement);
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('shows fallback notice and retry button when resume extraction fails', () => {
    const onRetry = vi.fn();
    render(
      <ResumeUploadCard
        fileName="scanned.pdf"
        uploading={false}
        removing={false}
        saving={false}
        extraction={{
          status: 'Failed',
          message:
            "We couldn't automatically extract your resume details. You can continue by entering your information manually.",
          personalFieldsCount: 0,
          workCount: 0,
          educationCount: 0,
          skillsCount: 0,
          languagesCount: 0,
          certificationsCount: 0,
          extractedSections: [],
        }}
        onUpload={vi.fn()}
        onRemove={vi.fn()}
        onRetryExtraction={onRetry}
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />,
    );

    expect(
      screen.getByText(/couldn't automatically extract your resume details/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry Extraction/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('MyInformationCard', () => {
  it('renders auto-filled badge, info banner, and lets the candidate edit extracted fields', () => {
    const onForm = vi.fn();
    const form = {
      ...emptyForm(),
      givenName: 'Dharshan',
      familyName: 'Chandran',
      phone: '9876543210',
      city: 'Chennai',
      country: 'India',
      addressLine1: 'Chennai, Tamil Nadu',
      autoFilledFields: ['givenName', 'familyName', 'phone', 'city'],
    };

    render(
      <MyInformationCard
        form={form}
        candidateEmail="dharshan.c@email.com"
        busy={false}
        onForm={onForm}
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />,
    );

    expect(screen.getByText('Auto-filled from Resume')).toBeInTheDocument();
    expect(screen.getByText(/We've filled your details from your resume/i)).toBeInTheDocument();
    expect(screen.getByDisplayValue('Dharshan')).toBeInTheDocument();
    expect(screen.getByDisplayValue('dharshan.c@email.com')).toBeDisabled();

    fireEvent.change(screen.getByDisplayValue('Dharshan'), { target: { value: 'Dharshan Kumar' } });
    expect(onForm).toHaveBeenCalledWith(
      expect.objectContaining({
        givenName: 'Dharshan Kumar',
        autoFilledFields: ['familyName', 'phone', 'city'],
      }),
    );
  });
});
