package lens;

import java.util.*;

final class EventClock {
    enum Type { EXIT, DEADLINE, ENTER }
    record Event(double at,Type type,long sequence,int request,int station) {}
    private final PriorityQueue<Event> heap=new PriorityQueue<>(Comparator.comparingDouble(Event::at)
        .thenComparing(Event::type).thenComparingLong(Event::sequence));
    private long sequence;
    double now;

    void add(double at,Type type,int id,int station) {
        if(at<now||!Double.isFinite(at)||sequence>=420000) throw new IllegalStateException("Invalid schedule");
        heap.add(new Event(at,type,sequence++,id,station));
    }

    Event next() {
        Event e=heap.remove();
        now=e.at;
        return e;
    }

    boolean finished(){return heap.isEmpty();}
}
