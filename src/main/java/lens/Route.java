package lens;

import java.util.*;

record Route(List<Station> nodes, List<String> links, String entry) {
    Route {
        nodes=List.copyOf(nodes);
        links=List.copyOf(links);
        var names=new HashSet<String>();
        for (var n:nodes) if(!names.add(n.name())) throw new IllegalArgumentException("Duplicate component");
        if(!names.contains(entry)||nodes.size()>32||links.size()>96||new HashSet<>(links).size()!=links.size())
            throw new IllegalArgumentException("Invalid topology");
        for(var link:links) {
            String[] ends=link.split(">",-1);
            if(ends.length!=2||!names.containsAll(Arrays.asList(ends)))
                throw new IllegalArgumentException("Unknown endpoint");
        }
        if(order(nodes,links,entry).size()!=nodes.size()) throw new IllegalArgumentException("Unreachable component");
    }

    private static List<Station> order(List<Station> nodes,List<String> links,String entry) {
        var degrees=new LinkedHashMap<String,Integer>();
        for(var n:nodes) degrees.put(n.name(),0);
        for(var link:links) degrees.merge(link.split(">")[1],1,Integer::sum);
        var ready=new ArrayDeque<String>();
        if(degrees.get(entry)==0) ready.add(entry);
        var result=new ArrayList<Station>();
        while(!ready.isEmpty()) {
            String name=ready.remove();
            result.add(nodes.stream().filter(n->n.name().equals(name)).findFirst().orElseThrow());
            for(var link:links) if(link.startsWith(name+">")) {
                String child=link.split(">")[1];
                if(degrees.merge(child,-1,Integer::sum)==0) ready.add(child);
            }
        }
        return result;
    }

    List<Station> steps() { return order(nodes,links,entry); }
    Route scale(String name,int capacity) {
        if(nodes.stream().noneMatch(n->n.name().equals(name))) throw new IllegalArgumentException("Unknown station");
        return new Route(nodes.stream().map(n->n.name().equals(name)?n.scaled(capacity):n).toList(),links,entry);
    }
}
