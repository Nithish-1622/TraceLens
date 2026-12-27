package lens;

import java.util.*;
import java.util.concurrent.*;
import java.util.function.Function;

final class JobQueue implements AutoCloseable {
    private final ThreadPoolExecutor executor=new ThreadPoolExecutor(2,2,0,TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(6),new ThreadPoolExecutor.AbortPolicy());
    private final LinkedHashMap<UUID,Job> jobs=new LinkedHashMap<>();

    static final class Job {
        final UUID id=UUID.randomUUID();
        volatile int progress;
        private String state="Queued";
        private Future<?> task;
        private Long version;

        synchronized Map<String,Object> view(){
            return Map.of("id",id,"state",state,"progress",progress,"version",version==null?0:version);
        }

        synchronized void cancel(){
            if(state.equals("Running")||state.equals("Queued")){
                state="Cancelled";
                task.cancel(true);
            }
        }

        void execute(Sweep input,Function<Sweep.Report,Long> save){
            synchronized(this){
                if(state.equals("Cancelled"))return;
                state="Running";
            }
            try {
                var report=input.run(p->progress=p);
                synchronized(this) {
                    if(state.equals("Cancelled"))return;
                    version=save.apply(report);
                    state="Complete";
                }
            } catch(RuntimeException e) {
                synchronized(this){if(!state.equals("Cancelled"))state="Failed";}
            }
        }
    }

    synchronized Job submit(Sweep input,Function<Sweep.Report,Long> save) {
        Job job=new Job();
        job.task=executor.submit(()->job.execute(input,save));
        jobs.put(job.id,job);
        if(jobs.size()>100) jobs.values().removeIf(j->jobs.size()>100 && j.task.isDone());
        return job;
    }

    synchronized Job get(UUID id){return jobs.get(id);}
    public void close(){executor.shutdownNow();}
}
