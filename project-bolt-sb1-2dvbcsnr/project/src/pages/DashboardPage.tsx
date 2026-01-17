@@ .. @@
 import { SermonCard } from '../components/SermonCard';
 import { CreateSermonModal } from '../components/CreateSermonModal';
 import { WellnessReminder } from '../components/WellnessReminder';
+import { SubscriptionStatus } from '../components/SubscriptionStatus';
 import { useAuth } from '../contexts/AuthContext';
@@ .. @@
         <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
           {/* Sidebar */}
           <div className="lg:col-span-1 space-y-6">
+            <SubscriptionStatus />
             <WellnessReminder />
@@ .. @@