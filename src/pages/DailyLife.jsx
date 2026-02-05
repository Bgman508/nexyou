import React, { useState, useEffect, useCallback } from 'react';
import { User } from '@/entities/User';
import { HealthAppointment } from '@/entities/HealthAppointment';
import { TransitPass } from '@/entities/TransitPass';
import { FoodOrder } from '@/entities/FoodOrder';
import { EducationRecord } from '@/entities/EducationRecord';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  HeartPulse, Bus, Utensils, BookOpen, Coffee, Calendar, Clock, Check, GraduationCap
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const DailyWidget = ({ title, icon, children, color }) => {
  const Icon = icon;
  return (
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
      <CardHeader>
        <CardTitle className={`text-lg flex items-center gap-3 ${color || 'text-white'}`}>
          <Icon className="w-5 h-5" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {children}
      </CardContent>
    </Card>
  );
};

export default function DailyLife() {
  const [data, setData] = useState({
    appointment: null,
    transit: null,
    order: null,
    education: null
  });
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      
      const [appointments, passes, orders, records] = await Promise.all([
        HealthAppointment.filter({ patient_email: { '$eq': user.email } }, '-appointment_date', 1),
        TransitPass.filter({ user_email: { '$eq': user.email } }, '', 1),
        FoodOrder.filter({ user_email: { '$eq': user.email }, status: { '$ne': 'delivered' } }, '-created_date', 1),
        EducationRecord.filter({ student_email: { '$eq': user.email } }, '', 1),
      ]);

      setData({
        appointment: appointments[0],
        transit: passes[0],
        order: orders[0],
        education: records[0]
      });

    } catch (err) {
      toast.error("Failed to load daily life integrations.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (isLoading) {
    return <LoadingSpinner centered text="Integrating your daily life..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-7xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Coffee className="text-purple-400" />
            Daily Life
          </h1>
          <p className="text-gray-400 mt-2">Your integrated dashboard for everyday tasks and services.</p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.appointment && (
            <DailyWidget title="Upcoming Appointment" icon={HeartPulse} color="text-red-400">
              <p className="font-bold text-white text-lg">{data.appointment.doctor_name}</p>
              <p className="text-sm text-gray-300">{data.appointment.specialty}</p>
              <div className="flex items-center gap-2 mt-2 text-sm text-gray-400">
                <Calendar className="w-4 h-4" />
                <span>{new Date(data.appointment.appointment_date).toLocaleString()}</span>
              </div>
            </DailyWidget>
          )}
          {data.transit && (
            <DailyWidget title="Transit Pass" icon={Bus} color="text-yellow-400">
              <p className="font-bold text-white text-2xl">${(data.transit.balance / 100).toFixed(2)}</p>
              <p className="text-sm text-gray-300">{data.transit.city}, {data.transit.country}</p>
              <div className="flex items-center gap-2 mt-2 text-sm text-green-400">
                <Check className="w-4 h-4" />
                <span>Auto-reload enabled</span>
              </div>
            </DailyWidget>
          )}
          {data.order && (
            <DailyWidget title="Active Order" icon={Utensils} color="text-orange-400">
              <p className="font-bold text-white text-lg">{data.order.restaurant_name}</p>
              <p className="text-sm text-gray-300 capitalize">Status: {data.order.status}</p>
              <div className="flex items-center gap-2 mt-2 text-sm text-gray-400">
                <Clock className="w-4 h-4" />
                <span>Est. Delivery: {new Date(data.order.estimated_delivery).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </DailyWidget>
          )}
           {data.education && (
            <DailyWidget title="Academics" icon={BookOpen} color="text-blue-400">
              <p className="font-bold text-white text-lg">{data.education.school_name}</p>
              <div className="flex items-center justify-between text-sm mt-2">
                <div className="flex items-center gap-2 text-gray-300">
                  <GraduationCap className="w-4 h-4" />
                  <span>GPA: {data.education.gpa}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <Check className="w-4 h-4" />
                  <span>Attendance: {data.education.attendance_rate}%</span>
                </div>
              </div>
            </DailyWidget>
          )}
        </div>
        
        {!Object.values(data).some(v => v) && (
          <div className="text-center py-16 border-2 border-dashed border-white/10 rounded-2xl">
            <h3 className="text-xl font-bold text-white">No integrations found</h3>
            <p className="text-gray-500 mt-2">Connect services in settings to see your daily life at a glance.</p>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}