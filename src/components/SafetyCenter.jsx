import React, { useState } from 'react';
import { SafetyReport } from '@/entities/SafetyReport';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, Send, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function SafetyCenter({ isOpen, setIsOpen, reportedUserEmail, reportedUserHandle, reportContext }) {
  const [reportType, setReportType] = useState('spam');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitReport = async () => {
    if (!description.trim()) {
      toast.error("Please provide a description of the issue.");
      return;
    }
    
    setIsSubmitting(true);
    try {
      const currentUser = await User.me();
      
      await SafetyReport.create({
        reporter_email: currentUser.email,
        reported_user_email: reportedUserEmail,
        reported_handle: reportedUserHandle,
        report_type: reportType,
        description: description,
        evidence: {
          context: reportContext,
        },
      });

      toast.success("Report submitted. Our team will review it shortly.");
      setDescription('');
      setIsOpen(false);
    } catch (error) {
      console.error("Error submitting report:", error);
      toast.error("Failed to submit report. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 text-2xl">
            <AlertTriangle className="w-6 h-6 text-red-400" />
            Report User
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            Report inappropriate behavior from @{reportedUserHandle}. Your report is anonymous.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <label className="text-sm font-medium text-gray-300">Reason for reporting</label>
            <Select value={reportType} onValueChange={setReportType}>
              <SelectTrigger className="w-full bg-white/5 border-white/20 mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="spam">Spam or Misleading</SelectItem>
                <SelectItem value="harassment">Harassment or Bullying</SelectItem>
                <SelectItem value="inappropriate_content">Inappropriate Content</SelectItem>
                <SelectItem value="fake_profile">Fake Profile or Impersonation</SelectItem>
                <SelectItem value="scam">Scam or Fraud</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-300">Description</label>
            <Textarea
              placeholder={`Please provide details about why you are reporting @${reportedUserHandle}...`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-white/5 border-white/20 mt-1"
              rows={4}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmitReport} disabled={isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Send className="w-4 h-4 mr-2" />
            )}
            Submit Report
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}