package lens;

import java.util.*;

/** Compact adjacent event windows without dropping counts or losing the final timestamp. */
final class PlaybackLog {
    private final List<Network.Frame> samples=new ArrayList<>();
    private int stride=1;
    void add(Network.Frame next){
        int i=samples.size()-1;
        if(i>=0 && samples.get(i).events()<stride)samples.set(i,merge(samples.get(i),next));
        else samples.add(next);
        if(samples.size()==250 && samples.getLast().events()==stride){
            for(int j=0;j<125;j++)samples.set(j,merge(samples.get(2*j),samples.get(2*j+1)));
            samples.subList(125,250).clear();
            stride*=2;
        }
    }
    private Network.Frame merge(Network.Frame a, Network.Frame b){
        return new Network.Frame(b.time(),b.request(),b.station(),b.event(),b.replica(),b.busy(),b.queued(),
            a.events()+b.events(),a.completed()+b.completed(),a.losses()+b.losses(),
            Math.max(a.peak(),b.peak()));
    }
    List<Network.Frame> frames(){return List.copyOf(samples);}
}
